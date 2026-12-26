import {roomMaps,glossGLSL} from './roomLight.js';

// All three openings can be seen from the postal hold. Share the old
// shadow texel budget between the bay, the bunks and the glasshouse.
// A light stays on its own side of the bulkhead as the viewer crosses it.
export function deckWindow(T,scene,bay){
 const smooth=T.MathUtils.smoothstep;
 function window(colour,power,pos,aim,w,h,pixels){
   const lamp=new T.DirectionalLight(colour,power);
   lamp.position.set(...pos);lamp.target.position.set(...aim);
   lamp.castShadow=true;lamp.shadow.mapSize.set(...pixels);
   Object.assign(lamp.shadow.camera,{left:-w,right:w,top:h,bottom:-h,near:1,far:118});
   lamp.shadow.normalBias=.032;lamp.shadow.bias=-.00029;
   scene.add(lamp.target,lamp);
   return lamp
 }
 const mobileShadow=scene.userData.touchAuto||scene.userData.lowPower;
 const port=window(0xd7edff,4.31,[92,22,59],[35,8,43],23,15,mobileShadow?[640,512]:[896,640]);
 const garden=window(0xffe0a4,5.63,[24,36,93],[0,8,73],16,13,mobileShadow?[512,384]:[576,512]);
 port.userData.windowX=50.29;
 // Only the quarters and nursery receive these shadows. Include the
 // mirrored floor below the deck, and keep the active shaft current.
 const frustum=new T.Frustum(),vp=new T.Matrix4();
 const quarters=new T.Box3(new T.Vector3(16,-44,28),new T.Vector3(70,44,80));
 const nursery=new T.Box3(new T.Vector3(-34,-44,56),new T.Vector3(34,44,110));
 scene.onBeforeRender=(renderer,area,eye)=>{
   if(!renderer.shadowMap.autoUpdate)return;
   const all=!area.userData.touchAuto;
   if(!all)frustum.setFromProjectionMatrix(vp.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
   port.shadow.autoUpdate=all||!port.shadow.map||area.userData.shaft===port||frustum.intersectsBox(quarters);
   garden.shadow.autoUpdate=all||!garden.shadow.map||area.userData.shaft===garden||frustum.intersectsBox(nursery)
 };
 // Three sorts directional lights with shadows before the rim. The
 // order of the shadow casters is the order we added them to the scene.
 const lighting=T.ShaderChunk.lights_fragment_begin
   .replace('DirectionalLight directionalLight;',`
     vec3 station=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz;
     float gardenLight=smoothstep(56.9,62.3,station.z);
     float cabinLight=smoothstep(17.,23.,station.x)*smoothstep(29.,31.,station.z);
     vec4 sunlight=vec4(1.-smoothstep(24.,36.,station.z),cabinLight,gardenLight,1.);
     DirectionalLight directionalLight;`)
   .replace('getDirectionalLightInfo( directionalLight, directLight );',`
     getDirectionalLightInfo( directionalLight, directLight );
     directLight.color*=sunlight[UNROLLED_LOOP_INDEX];
     directLight.visible=sunlight[UNROLLED_LOOP_INDEX]>0.;`);
 const seen=new WeakSet();
 function applyWindowLight(object){
   const mat=object.material;
   if(!(mat?.isMeshStandardMaterial||mat?.isMeshPhongMaterial||mat?.isMeshLambertMaterial)||seen.has(mat))return;
   seen.add(mat);
   const key=mat.customProgramCacheKey(),compile=mat.onBeforeCompile;
   mat.customProgramCacheKey=()=>key+'|station';
   mat.onBeforeCompile=function(shader,renderer){
     compile.call(this,shader,renderer);
     shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lighting)
   }
 }
 // One shaft pass. Across the enclosed hold it falls away completely
 // before the next window comes into view.
 function aimDeck(eye,onDeck){
   const {x,z}=eye.position;
   const panes=onDeck&&z>29&&x>12;
   const plants=onDeck&&!panes&&z>54;
   scene.userData.shaft=plants?garden:panes?port:bay;
   scene.userData.mist=plants?smooth(z,54,64)*(1-smooth(x,7,12)):panes?smooth(x,12,25)*smooth(z,29,32):
     onDeck?1-smooth(z,19,29):1
 }
 return {apply:()=>scene.traverse(applyWindowLight),aimDeck}
}

// Most of the crew deck, including the moving curtain, uses one material.
// Sample indirect light in ship coordinates so a local origin on each
// hinged part never moves the light. Keep the windows and board live.
export function cabinPaint(T,mat){
 const room=roomMaps(T,'quarters');
 mat.bakedFloor=room.bakedFloor.value;
 mat.bounceVolume=room.bounceVolume.value;
 mat.roomGloss=room.roomGloss?.value;
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,room);
   s.vertexShader='varying vec3 cabin;\n'+s.vertexShader.replace('#include <project_vertex>',`
     cabin=(modelMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>`);
   s.fragmentShader=glossGLSL+`
     varying vec3 cabin;
     uniform vec3 roomOrigin,roomSize;
     uniform sampler2D bakedFloor;
     uniform highp sampler3D bounceVolume;
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 face=inverseTransformDirection(normal,viewMatrix);
     vec3 p=cabin-vec3(0.,6.45,0.);
     vec3 uvw=(cabin-roomOrigin)/roomSize;
     float deck=(1.-smoothstep(.04,.29,abs(p.y)))*smoothstep(.38,.96,face.y);
     vec4 light=mix(texture(bounceVolume,uvw+.17*face/roomSize),texture2D(bakedFloor,uvw.xz),deck);
     vec3 board=p-vec3(34.,1.43,43.);
     vec2 tape=p.xz-vec2(32.,30.7);
     vec3 albedo=diffuseColor.rgb;
     float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
     outgoingLight*=mix(vec3(.27,.29,.39),vec3(.94,1.,1.),.24+.76*light.a);
     outgoingLight+=albedo*light.rgb*light.rgb*3.56;
     // The blue floor guide in the hold runs into the amber cabin lights.
     outgoingLight+=vec3(.016,.149,.22)*exp(-abs(p.z-42.)*.74-abs(p.y)*.77)*(1.-smoothstep(18.,23.3,p.x));
     outgoingLight+=vec3(.12,.059,.012)*exp(-abs(p.x-22.1)*.48-abs(abs(p.z-42.)-1.65)*1.45-abs(p.y)*.7);
     outgoingLight+=vec3(.014,.243,.36)*exp(-.164*dot(board,board));
     outgoingLight+=vec3(.154,.059,.27)*exp(-.054*dot(tape,tape));
     outgoingLight+=vec3(.021,.099,.139)*exp(-abs(p.x-50.)*.62);
     outgoingLight+=vec3(.136,.051,.011)*exp(-length(p-vec3(24.51,2.16,33.14))*.89);
     outgoingLight+=vec3(.23,.089,.033)*exp(-abs(p.z-56.83)*.64);
     outgoingLight+=vec3(.29,.104,.036)*exp(-distance(p.xz,vec2(25.3,51.74))*.58);
     if(p.x<25.8&&p.z<39.){
       float level=mod(p.y-.72,2.34);
       vec3 bedside=vec3(p.x-23.81,(level-1.8)*.76,p.z-32.58);
       outgoingLight+=vec3(.94,.42,.137)*exp(-dot(bedside,bedside)*.82)*(.13+albedo);
       outgoingLight*=.71+.29*smoothstep(.01,.36,level);
     }
     // Foreshortened reflections on the waxed floor. Window edges stay
     // attached to their frames, regardless of the viewing angle.
     if(deck>.01){
       vec3 r=reflect(normalize(cabin-cameraPosition),face);
       vec3 reflected=roomReflection(cabin,r,.39+.15*(1.-edge));
       float extent=(50.46-p.x)/max(r.x,.001);
       vec2 window=p.yz+extent*r.yz;
       float panel=abs(fract((window.y-30.464)/5.296)-.5);
       float glass=smoothstep(1.36,1.64,window.x)*(1.-smoothstep(5.16,6.22,window.x))
         *(1.-smoothstep(.396,.492,panel))*smoothstep(30.,31.,window.y)*(1.-smoothstep(56.,57.,window.y));
       float glossy=deck*(.28+1.52*edge);
       outgoingLight+=glossy*(.22*reflected+vec3(.09,.18,.27)*glass)*smoothstep(21.16,24.51,p.x);
       outgoingLight+=vec3(.48,.526,.59)*deck*light.a*(.065+.26*edge)*smoothstep(21.16,24.51,p.x);
     }
     #include <opaque_fragment>
   `)
 }
}

// The cable on the starboard side dips between clamps. The stripes and
// mounting brackets are part of the same draw as the pressure shell.
export function bracing(T,{box,round,part,peg,side,strip}){
 const iron=0x232934,oxide=0x833b23,foil=0x82766b,cream=0xefd2a0,lead=0x10161e;
 for(let i=0;i<5;i++){
   const z=33.112+i*5.296;
   for(const y of [1.6,5.765,5.935]){
     box(y<2?iron:foil,50.392,y,z,.314,.079,4.94)
   }
   // Fasteners break the silhouette of the heavy jambs.
   for(const s of [-1,1]){
     const u=z+s*2.362;
     box(iron,50.286,3.674,u,.52,4.493,.11);
     box(foil,50.097,3.674,u,.21,4.535,.054);
     for(const y of [1.71,2.13,4.909,5.483]){
       box(oxide,49.91,y,u,.321,.18,.379);
       side(lead,49.74,y,u,.13,.08);
       side(foil,49.68,y,u,.079,.07)
     }
     box(iron,49.47,5.519,z+s*1.68,.224,.16,1.833,s*.651);
     box(lead,48.21,6.91,u,.18,.27,.846);
     box(oxide,48.21,6.62,u,.188,.067,.807)
   }
   for(let j=0;j<3;j++){
     const x=48.08+.158*j,y=6.71-j*.12;
     const d=(.53+.31*Math.cos(i*3+j))*(j===0?1.72:1);
     const cable=new T.CatmullRomCurve3(Array.from({length:7},(_,k)=>{
       const s=k/6;
       return new T.Vector3(x-.18*Math.sin(s*6.283),y-d*Math.sin(s*Math.PI),z+5.296*(s-.5))
     }));
     part(new T.TubeGeometry(cable,13,.064-j*.009,6,false),j===1?oxide:lead,0,0,0,1,1,1)
   }
   if(i===2){
     // Two handholds below the opening and the reader for passing mail.
     for(const u of [z-.71,z+.71]){
       box(lead,49.708,1.428,u,.326,.196,.083);
       peg(foil,49.612,1.67,u,.069,.437)
     }
     round(iron,49.481,1.527,z,1.049,.18,.894);
     box(lead,49.46,1.692,z,.823,.239,.709);
     box(foil,49.405,1.816,z,.859,.081,.84);
     box(iron,49.4,1.874,z,.798,.04,.813);
     for(let k=0;k<5;k++)strip(k?0x6beafc:0xff7243,49.136,1.904,z+.102*(k-2),.155,.027,.059);
     side(lead,49.111,2.039,z,.251,.342);
     side(iron,49.358,2.036,z,.316,.234);
     side(lead,48.913,2.039,z,.281,.107);
     side(0x377fa3,48.852,2.039,z,.197,.024)
   }
 }
 // Faded tape under the warm lamps of Tove's lending library.
 // Each returned cartridge has a paper index tab.
 for(let j=0;j<3;j++){
   const x=39.63+j*3.352;
   for(let k=0;k<4;k++){
     const y=.626+k*.951;
     box(iron,x,y-.406,31.243,3.07,.063,.357);
     for(let i=0;i<9;i++){
       if(i%3===2)continue;
       const at=x-1.28+.298*i;
       box((i+k)%3?cream:oxide,at,y-.215,31.301,.18,.115,.02);
       box(iron,at,y-.213,31.315,.122,.018,.011)
     }
   }
   box(iron,x,4.521,30.921,3.17,.239,.713,-.209);
   strip(cream,x,4.404,31.149,3.05,.054,.168)
 }
 // Each seat has a zip, two fabric pulls and a separate kick plate.
 for(const [x,z,w] of [[30.14,54.267,7.63],[44,54.267,5.666],[43.1,38.508,5.593]]){
   box(foil,x,.146,z-.794,w,.052,.024);
   const count=Math.round(w/1.61),pitch=w/count;
   for(let j=0;j<count;j++){
     const seat=x-w/2+pitch*(j+.5);
     box(oxide,seat,.644,z-.679,pitch-.108,.036,.034);
     for(const s of [-1,1]){
       box(iron,seat+s*pitch*.33,.411,z-.593,.061,.216,.152,.186);
       box(foil,seat+s*pitch*.33,.341,z-.71,.102,.058,.067)
     }
   }
 }
}

// From the bunks this is a blue sliver. Close to the glass the weather
// bands are wide enough to follow. Keep the geometry outside the flight path.
export const quarterMoon=[202,-6.41,38.7];
function planet(T,room,field){
 const clock={value:0};
 const ice=new T.ShaderMaterial({
   uniforms:{cloud:{value:field},time:clock},
   vertexShader:`varying vec3 v;
    void main(){v=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;
     uniform sampler2D cloud;
     uniform float time;
     float n(vec2 p){return texture2D(cloud,p).r-.5;}
     float cirrus(vec2 uv){
       vec2 p=uv*vec2(.89,2.78)+vec2(.00073*time,0.);
       p+=.37*vec2(n(p*.66),n(p.yx*.81+.13));
       float a=n(p)+.51*n(p*3.41)+.24*n(p*9.52)+.16*n(p*31.);
       return smoothstep(-.047,.205,a+.174*abs(uv.y));
     }
     void main(){
       vec3 N=normalize(v);
       vec2 p=vec2(N.z-.29*N.x,N.y+.12*N.x);
       float day=dot(N,normalize(vec3(-.053,.37,-.92)));
       float light=smoothstep(-.12,.81,day);
       vec3 toEye=normalize(cameraPosition-vec3(202.,.04,38.7)-41.7*N);
       float haze=1.-clamp(dot(toEye,N),0.,1.);
       float q=n(p*1.46)+.57*n(p*5.003)+.18*n(p*17.04)+.081*n(p*46.721);
       float sea=1.-smoothstep(.01,.093,q+abs(p.y)*.087);
       float glint=pow(max(0.,dot(N,normalize(vec3(-.8,.24,-.58)))),27.);
       vec3 land=mix(vec3(.146,.237,.327),vec3(.764,.828,.87),smoothstep(.03,.31,q));
       vec3 rock=mix(land,vec3(.017,.073,.16)+glint*vec3(.44,.59,.64),sea);
       float veil=cirrus(p),shadow=cirrus(p+vec2(-.007,.011));
       rock*=1.-.52*shadow;
       vec3 c=mix(rock,vec3(.94,.91,.858),veil*.82);
       c*=vec3(.005,.017,.031)+vec3(.997,1.,1.)*light;
       c+=vec3(.009,.066,.19)*(.16+.84*light);
       c+=vec3(.14,.53,.95)*pow(haze,2.47)*(.046+1.96*light);
       c+=vec3(.53,.76,1.)*pow(haze,12.)*(.03+light);
       c+=vec3(.175,.066,.043)*exp(-abs(day-.025)*14.)*(.2+.8*veil);
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const moon=new T.Mesh(new T.SphereGeometry(41.7,92,52),ice);
 moon.position.set(...quarterMoon);
 moon.renderOrder=7;room.add(moon);
 const halo=new T.Mesh(moon.geometry,new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
   vertexShader:`varying vec3 p;
     void main(){p=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 p;
     void main(){
       vec3 N=normalize(p);
       float f=dot(N,normalize(vec3(-.05,.37,-.92)));
       vec3 eye=cameraPosition-vec3(202.,.04,38.7);
       float h=max(0.,length(cross(eye,normalize(N*43.4514-eye)))-41.7);
       float glow=exp(-2.68*h)*(.024+1.16*smoothstep(-.24,.68,f));
       gl_FragColor=vec4(vec3(.17,.49,1.)*glow,1.);
       #include <colorspace_fragment>
     }`
 }));
 halo.position.copy(moon.position);halo.scale.setScalar(1.042);room.add(halo);
 return clock
}

export function lookout(T,room,camera,api,use,plane,fleck,tex){
 const clock=planet(T,room,fleck);
 const wing=plane.clone(),light=new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:0x77caff});
 wing.getObjectByName('feet').visible=false;
 wing.scale.setScalar(.566);
 for(const s of [-1,1]){
   const sprite=new T.Sprite(light);
   sprite.position.set(s*2.53,2.34,4.73);sprite.scale.set(3.29,3.29,1);wing.add(sprite)
 }
 room.add(wing);wing.visible=false;
 const eye=new T.PerspectiveCamera(),aim=new T.Vector3(),centre=new T.Vector3(49.16,9.667,43.69);
 const clamp=v=>Math.min(1,Math.max(0,v));
 const ease=v=>(v=clamp(v),v*v*(3-2*v));
 const label='Watch the mail run',duration=6.8;
 let age=0,play=false,blend=0;
 const scope=use(48.81,43.695,label,()=>{
   if(play){play=false;api.foley('metal',.42)}
   else{play=true;age=0;api.foley('windClock',.35)}
   scope.label=play?'Step back':label
 },0,3.17);
 return function watch(dt,time,x,z,free){
   clock.value=time;
   if(!free||Math.hypot(x-48.81,z-43.695)>3.25)play=false;
   const before=age;
   if(play)age+=dt;
   if(age>duration)play=false;
   scope.label=play?'Step back':label;
   if(!play&&!blend){wing.visible=false;return false}
   // No side effects when the player walks away or opens the map.
   blend=api.reduced?+play:clamp(blend+(play?dt/.64:-dt/.39));
   if(play&&before<2.29&&age>=2.29){
     api.foley('flyby',.31,-.27);
     api.remember('liner-lookout')
   }
   const q=age/duration;
   wing.position.set(59+q*(4+q*22),1.12+q*(.87+2.69*q),23.3+q*43.7);
   wing.rotation.set(.037+.094*q,-Math.PI+Math.atan2(4+44*q,43.7),-.28+.58*Math.sin(q*5.6),'YXZ');
   wing.visible=blend>0;
   eye.position.copy(centre);
   const pan=api.reduced?0:1.343*Math.sin(q*4.38-1.648);
   aim.set(78,7.37,43.69+pan);
   eye.lookAt(aim);const f=ease(blend);
   camera.position.lerp(eye.position,f);camera.quaternion.slerp(eye.quaternion,f);
   camera.fov+=(camera.aspect<.88?72-camera.fov:46-camera.fov)*f;
   camera.updateProjectionMatrix();
   return blend>0
 }
}
