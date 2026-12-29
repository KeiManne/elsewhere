import {gallery} from './saltGallery.js';
import {reliefMap,weather} from './relief.js';
import {streetPlate} from './streetPlate.js';
import seabreeze from './surfaces/seabreeze.webp';
import cliffFace from './surfaces/bluff.jpg';
import renderFinish from './surfaces/clay.jpg';
import {noiseLayers} from '../src/sand.js';

export function* harbour({T,scene,road,prop,terrain,batch,random,length,samples,V,red,cream,black,cylinder,pitExit,cape}){
 const {sin,cos,PI,hypot}=Math,water=-10.9;
 scene.fog=new T.FogExp2(0xffe3c6,.00375);
 const hemi=new T.HemisphereLight(0xc0e4ff,0xffbf88,1.68);
 scene.add(hemi);
 const sun=new T.DirectionalLight(0xffdfb0,5.24);
 sun.position.set(254,102,149);sun.target.position.set(51,0,0);scene.add(sun,sun.target);
 const shadowSize=scene.userData.touchAuto||scene.userData.lowPower?1024:2048;
 sun.castShadow=true;sun.shadow.mapSize.set(shadowSize,shadowSize);
 Object.assign(sun.shadow.camera,{left:-193,right:193,top:207,bottom:-207,near:2,far:598});
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.125;sun.shadow.bias=-.00021;
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;

 const sunlight=sun.position.clone().sub(sun.target.position).normalize();
 const clouds=streetPlate(T,seabreeze);
 clouds.wrapS=T.RepeatWrapping;clouds.generateMipmaps=false;clouds.minFilter=T.LinearFilter;
 const uSkyTop={value:new T.Color().setRGB(.011,.452,.824)};
 const uSkyGlow={value:new T.Color().setRGB(1,.938,.809)};
 const uSeaFog={value:new T.Color().setRGB(.89,.886,.765)};
 const uNight={value:0};
 const uniforms={clouds:{value:clouds},sunDirection:{value:sunlight},noise:{value:yield* noiseLayers(T,random)},time:{value:0},uSkyTop,uSkyGlow,uSeaFog,uNight};
 const sky=new T.Mesh(new T.SphereGeometry(1,24,12),new T.ShaderMaterial({
   uniforms,side:T.BackSide,depthWrite:false,vertexShader:`
   varying vec3 ray;
   void main(){ray=position;gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;}`,
   fragmentShader:`
   varying vec3 ray;
   uniform sampler2D clouds;
   uniform vec3 sunDirection,uSkyTop,uSkyGlow;
   uniform float time,uNight;
   void main(){
     vec3 d=normalize(ray);
     float a=max(.02,d.y),sun=distance(d,sunDirection);
     vec3 c=mix(uSkyTop,uSkyGlow,exp(-a*7.55));
     float r=distance(d,normalize(vec3(.27,.29,-1.)));
     c=mix(c,vec3(1.,.858,.714),.51*(1.-.35*uNight)*(1.-smoothstep(.117,.119,r)));
     if(uNight>.01){
       vec3 sc=floor(d*230.);
       float ss=fract(sin(dot(sc,vec3(27.1,373.72,44.5)))*7942.2);
       c+=vec3(.88,.93,1.)*uNight*smoothstep(.9974,.9995,ss)*smoothstep(.12,.48,d.y);
     }
     // The bake contains separate optical depth, sun and skylight. Keep
     // the seam's derivatives short as the camera looks down the straight.
     vec2 uv=vec2(atan(d.x,d.z)*.15915494+.5+sin(time*.052)*.006,asin(clamp(d.y,-1.,1.)));
     vec2 dx=dFdx(uv),dy=dFdy(uv);
     dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
     vec3 air=textureGrad(clouds,uv,dx,dy).rgb;
     float mask=smoothstep(.021,.12,d.y)*(1.-smoothstep(.77,1.,d.y))*smoothstep(.045,.255,sun);
     vec3 cloud=vec3(.663,.773,.875)*air.r+vec3(.185,.154,.134)*air.b;
     cloud+=air.g*(vec3(.46,.345,.19)+vec3(.19,.11,.046)*exp(-sun*1.9));
     cloud*=mix(vec3(1.),vec3(.32,.38,.54),uNight);
     c+=mask*(cloud-c*air.r);
     c+=(1.-.72*uNight)*(vec3(1.,.68,.41)*(.48*exp(-sun*3.7)+.37*exp(-sun*15.))+.75*(1.-smoothstep(.038,.041,sun)));
     gl_FragColor=vec4(c,1.);
     gl_FragColor=sRGBTransferEOTF(gl_FragColor);
     #include <colorspace_fragment>
   }`}));
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);
 // One painted depth map anchors the foam to the actual moorings, rocks and
 // supporting piers. Two moving sets of wavelets break up its waterline.
 const shoalSize=scene.userData.touchAuto||scene.userData.lowPower?512:1024;
 const shoals=document.createElement('canvas');shoals.width=shoals.height=shoalSize;
 const sand=shoals.getContext('2d');
 sand.fillStyle='black';sand.fillRect(0,0,shoalSize,shoalSize);
 sand.translate(shoalSize/2,shoalSize/2);sand.scale(shoalSize/512,shoalSize/512);sand.translate(-55,0);
 function shoal(x,z,rx,rz){
   sand.save();sand.translate(x,z);sand.scale(rx,rz);
   const edge=sand.createRadialGradient(0,0,.41,0,0,1.56);
   edge.addColorStop(0,'#fff');edge.addColorStop(.49,'#aaaaaa');edge.addColorStop(1,'#00000000');
   sand.fillStyle=edge;sand.fillRect(-1.6,-1.6,3.2,3.2);sand.restore()
 }
 for(let i=0;i<544;i+=8){
   const {v}=road(length*i/544);shoal(v.x,v.z,4.63,4.63)
 }
 const depthTex=new T.CanvasTexture(shoals);depthTex.format=T.RedFormat;
 uniforms.depthMap={value:depthTex};
 const sea=new T.Mesh(new T.PlaneGeometry(1350,1350,84,84),new T.ShaderMaterial({
   uniforms,vertexShader:`varying vec3 at;uniform float time;
    void main(){
      at=(modelMatrix*vec4(position,1.)).xyz;
      at.y+=.16*sin(dot(at.xz,vec2(.139,.092))+time*.91)+.12*sin(at.z*.22-time*.69);
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,
   fragmentShader:`
    uniform sampler2D noise,depthMap;
    uniform vec3 sunDirection,uSkyTop,uSkyGlow,uSeaFog;
    uniform float time,uNight; varying vec3 at;
    void main(){
      float d=length(at-cameraPosition);
      vec3 v=normalize(cameraPosition-at);
      vec2 p=at.xz;
      vec2 w=texture2D(noise,p*vec2(.0035,.009)+vec2(.004,-.009)*time).rg;
      vec2 ripple=texture2D(noise,p*vec2(.019,.054)+.09*w+time*vec2(-.01,.024)).rg-.5;
      vec2 crest=texture2D(noise,p*vec2(-.041,.127)+ripple*.019-time*.031).rg-.5;
      vec3 n=normalize(vec3(ripple.x*.21+crest.x*.133,1.,ripple.y*.238+crest.y*.1));
      float fresnel=pow(1.-clamp(dot(v,n),0.,1.),3.6);
      float shelf=texture2D(depthMap,(p-vec2(55.,0.))/512.+.005*ripple).r;
      vec3 deep=vec3(.019,.259,.411),lagoon=vec3(.124,.81,.788);
      vec3 c=mix(deep,lagoon,clamp(w.x*.86+shelf*.46+ripple.x*.19,0.,1.));
      c*=mix(vec3(1.),vec3(.34,.42,.58),uNight);
      // Reflect the banks towards the camera. Sample the same shoals
      // that make the breakers, so open water keeps a clean horizon.
      vec3 reflection=reflect(-v,n);
      vec2 coastUV=(p-vec2(55.,0.))/512.;
      vec2 ray=reflection.xz*(.0054/max(.18,reflection.y));
      float bank=texture2D(depthMap,coastUV+ray).r;
      float horizon=texture2D(depthMap,coastUV+ray*3.).r;
      float bankShade=smoothstep(.27,.93,max(bank,horizon*.89));
      float moodShift=clamp(uNight+length(uSkyTop-vec3(.011,.452,.824)),0.,1.);
      vec3 skyRefTop=mix(vec3(.255,.725,.938),uSkyTop*1.15,moodShift);
      vec3 sky=mix(uSkyGlow*vec3(.974,.968,.944),skyRefTop,smoothstep(.01,.71,reflection.y));
      c=mix(c,mix(sky,vec3(.103,.292,.36)*(1.-.55*uNight),bankShade),.12+.54*fresnel);
      c*=1.-.28*bankShade;
      float sparkle=max(0.,dot(reflect(-v,n),sunDirection));
      c+=vec3(1.,.87,.63)*(1.-.55*uNight)*(1.29*pow(sparkle,156.)+.32*pow(sparkle,18.));
      float ripples=smoothstep(.163,.225,ripple.x*.53+crest.x*.51+.074*sin(p.y*5.+time*1.4));
      float foam=smoothstep(.54,.79,shelf+.58*ripple.x+.45*crest.y)*(.45+.55*smoothstep(-.12,.13,crest.y));
      float wake=sin(48.*shelf-time*2.+ripple.y*4.);
      c*=1.-.38*smoothstep(.36,.79,shelf);
      c=mix(c,vec3(.94,1.,.966)*mix(1.,.55,uNight),clamp((.59+.24*wake)*foam+.39*ripples,0.,.94));
      gl_FragColor=vec4(mix(c,uSeaFog,smoothstep(62.,348.,d)),1.);
      gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      #include <colorspace_fragment>
    }`}));
 // Keep ten-metre wave cells by the road. Stretch only the distant sea.
 const waves=sea.geometry.attributes.position;
 const edge=x=>x*(.6+.4*(x/675)**4);
 for(let i=0;i<waves.count;i++)waves.setXY(i,edge(waves.getX(i)),edge(waves.getY(i)));
 sea.rotation.x=-PI/2;sea.position.set(55,water,0);scene.add(sea);
 const {part,box}=terrain;
 // Limewash picks up blue light from the sea at the foot of each building.
 // Break the broad faces up with faint trowel marks and rain beneath sills.
 const lime=new T.MeshLambertMaterial();
 lime.onBeforeCompile=shader=>{
   shader.uniforms.coatNoise=uniforms.noise;
   shader.vertexShader='varying vec3 wallPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     wallPoint=(instanceMatrix*vec4(position,1.)).xyz;
   `);
   shader.fragmentShader='uniform sampler2D coatNoise;varying vec3 wallPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 uv=vec2(wallPoint.x+wallPoint.z,wallPoint.y);
     vec2 stain=texture2D(coatNoise,uv*vec2(.18,.023)).rg;
     float plaster=texture2D(coatNoise,uv*.49).r;
     float wet=1.-smoothstep(-10.7,-5.6,wallPoint.y+stain.y*.86);
     outgoingLight*=.63+.36*stain.x+.29*plaster;
     outgoingLight*=mix(vec3(1.),vec3(.37,.66,.79),wet);
     #include <opaque_fragment>
   `)
 };
 weather(lime,reliefMap(T,scene,renderFinish),6.2,1.12,.66);
 const masonry=new T.BoxGeometry(),paneFace=new T.PlaneGeometry();
 const glass=new T.MeshPhongMaterial({shininess:91,specular:0x998780});
 glass.onBeforeCompile=shader=>{
   shader.uniforms.uNight=uNight;
   shader.uniforms.sunDirection=uniforms.sunDirection;
   shader.vertexShader='varying vec3 windowCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     // The glazing has a single outward face. Retain its handedness
     // around corners and on the opposite side of the same building.
     float u=position.x*sign(instanceMatrix[2].z-instanceMatrix[2].x);
     windowCoord=vec3(u+.5,position.y+.5,fract(dot(instanceMatrix[3].xyz,vec3(.137,.782,.641))));
   `);
   shader.fragmentShader='uniform float uNight;uniform vec3 sunDirection;varying vec3 windowCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float seed=windowCoord.z;
     float angle=abs(dot(normal,normalize(vViewPosition)));
     vec2 pane=windowCoord.xy;
     float recess=1.-smoothstep(.71,.956,pane.y);
     float drape=pane.x+.109*(ray.x+ray.z);
     float fold=.5+.5*sin(64.*drape+seed*5.);
     float fabric=smoothstep(.21+.23*seed,.231+.23*seed,abs(drape-.5));
     vec3 shade=mix(vec3(.024,.043,.065),vec3(.168,.106,.055),step(.76,seed));
     outgoingLight=mix(shade,vec3(.246,.18,.108)*(.76+.24*fold),fabric)*(.39+.61*recess);
     float sky=smoothstep(-.09,.19,ray.y);
     vec3 scene=mix(vec3(.202,.139,.092),vec3(.225,.494,.795),sky)*(1.-.65*uNight);
     outgoingLight+=scene*(.173+.57*pow(1.-angle,3.))*(.32+.68*recess);
     outgoingLight+=vec3(.85,.671,.426)*(1.-.6*uNight)*pow(max(0.,dot(ray,sunDirection)),87.);
     outgoingLight+=vec3(1.15,.62,.24)*uNight*step(.45,seed)*(.45+.55*recess);
     #include <opaque_fragment>
   `)
 };
 const clear=(x,z,r)=>!samples.some(p=>hypot(p.x-x,p.z-z)<r+9);
 const rock=new T.DodecahedronGeometry(1),cone=new T.ConeGeometry(1,1,10),hull=new T.CylinderGeometry(1,.71,1,12);
 // The same stone runs through the headland and the little islands. A dark
 // tide mark sits below its dry layers, just above the moving water.
 const sandstone=new T.MeshLambertMaterial();
 sandstone.onBeforeCompile=shader=>{
   shader.uniforms.grain=uniforms.noise;
   shader.vertexShader='varying vec3 cliff;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     cliff=(instanceMatrix*vec4(position,1.)).xyz;
   `);
   shader.fragmentShader='uniform sampler2D grain;varying vec3 cliff;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 p=vec2(cliff.x+.84*cliff.z,cliff.y);
     float seam=texture2D(grain,p*vec2(.014,.061)).r;
     float edge=texture2D(grain,p*.031).g;
     float salt=cliff.y+10.9+seam*.72-.37;
     vec2 fine=texture2D(grain,p*vec2(.064,.155)).rg;
     float layers=cliff.y*1.17+cliff.x*.105+seam*2.6+fine.x*.44;
     float ledge=sin(layers*2.74+edge*3.1);
     float split=smoothstep(.71,.983,ledge)*smoothstep(.15,.82,fine.y);
     float wash=smoothstep(.37,.65,seam+.075*sin(layers));
     outgoingLight*=mix(vec3(.98,.64,.57),vec3(1.35,1.19,1.),wash);
     outgoingLight*=.72+.37*seam+.19*edge+.18*fine.x-.25*split;
     outgoingLight+=vec3(.083,.062,.047)*smoothstep(.77,.91,sin(layers+.15))*(.42+.72*fine.y);
     outgoingLight*=mix(vec3(.28,.51,.62),vec3(1.),smoothstep(1.,2.7,salt));
     outgoingLight+=vec3(.43,.55,.58)*(1.-smoothstep(.38,.95,salt));
     #include <opaque_fragment>
   `)
 };
 weather(sandstone,reliefMap(T,scene,cliffFace),14.2,2.,2.31);
 const colours=[0xf5d49c,0xed987e,0xe2a55c,0xf7e6c3,0xe58c69,0xaed2cd],seaBlue=0x123e58;
 // Curved fronds catch a sliver of sun down their ridges.
 const palmLeaf=new T.PlaneGeometry(1,1,2,7),leaf=palmLeaf.attributes.position;
 for(let j=0;j<leaf.count;j++){
   const u=leaf.getX(j),v=.5+leaf.getY(j);
   leaf.setXYZ(j,-u*(.14+.93*sin(v*PI)**.7),v*(1.04-v*1.41)-.21*Math.abs(u),v)
 }
 palmLeaf.computeVertexNormals();
 const leaves=new T.MeshLambertMaterial({side:T.DoubleSide});
 leaves.onBeforeCompile=s=>{
   s.uniforms.breeze=uniforms.time;
   s.vertexShader='uniform float breeze;varying vec2 frond;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     frond=uv;
     float phase=instanceMatrix[3].x*.26+instanceMatrix[0].x*2.;
     transformed.y+=uv.y*uv.y*(.062*sin(breeze*1.83+phase)+.04*cos(breeze*3.12+phase*3.));
   `);
   s.fragmentShader='varying vec2 frond;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float rib=abs(frond.x-.5);
     float joint=frond.y*117.-rib*11.+.42*sin(frond.y*38.);
     float vein=sin(joint),detail=1.-smoothstep(1.7,4.8,fwidth(joint));
     float barb=smoothstep(.056,.49,rib);
     if(vein*detail>1.-.82*barb)discard;
     outgoingLight*=.64+frond.y*.56+vein*.16*detail;
     outgoingLight+=vec3(.092,.142,.017)*barb*frond.y;
     outgoingLight+=vec3(.13,.18,.024)*(1.-smoothstep(0.,.03,rib));
     #include <opaque_fragment>
   `)
 };
 const bark=new T.CylinderGeometry(.146,.274,1,8);
 function palm(x,y,z,h,wind=random){
   part(bark,0x8e5f43,x,y+h*.5,z,1,h,1,[0,0,.059]);
   for(let j=1;j<7;j++){
     const f=j/7;
     part(cylinder,0x70422e,x+.059*h*(.5-f),y+h*f,z,.29-.117*f,.117,.29-.117*f,[0,0,.059])
   }
   for(let j=0;j<9;j++){
     const a=j*PI*2/9,r=1.36+wind()*.56;
     part(palmLeaf,[0x237958,0x57882e,0x7c9d39][j%3],x-h*.03,y+h,z,.85,r*2.36,r*2.04,[.235*sin(4*a),a,.19*cos(2*a),'YXZ'],leaves)
   }
 }
 function villa(x,z,y,w,h,d,i,front=false,quay=0){
   const c=colours[i%6];
   part(masonry,c,x,y+h*.5,z,w,h,d,null,lime);
   box(cream,x,y+h-.11,z,w+.6,.43,d+.56);
   box(0xa45540,x,y+h+.25,z,w+.19,.45,d+.18);
   box(0xd96e50,x,y+h+.68,z,w*.816,.48,d*.825);
   if(i%4===0)box(c,x-w*.12,y+h+1.3,z+.31,w*.55,1.4,d*.5);
   // Look at both approaches. West-facing shutters on the quay catch
   // the last turn, where we see the opposite side from the starting row.
   const side=quay||(x>60?-1:1),dir=quay||z<=0?1:-1;
   for(let j=1;j<h/3.42;j++){
     const yy=y+h+1-j*3.42;
     for(let k=-1;k<=1;k++){
       const pane=[0x1b3c58,0x235069,0x21475d,0x304e5e][(k+1+i+j)%4];
       const xPane=s=>part(paneFace,pane,x+s*(w*.501+.06),yy,z+k*d*.288,d*.149,1.97,1,[0,s*PI/2,0],glass);
       const zPane=s=>part(paneFace,pane,x+k*w*.286,yy,z+s*(d*.501+.06),w*.151,1.97,1,[0,s===1?0:PI,0],glass);
       xPane(side);zPane(dir);
       if(!quay||j%2===0)xPane(-side);
       if(!quay)zPane(-dir);
       if(!front)continue;
       for(const axis of [0,1]){
         const width=axis?d:w,span=width*.149;
         const face=(colour,u,v,a,b,out,deep)=>axis?
           box(colour,x+side*(.5*w+out),yy+v,z+k*d*.288+u,deep,b,a):
           box(colour,x+k*w*.286+u,yy+v,z+dir*(.5*d+out),a,b,deep);
         face(cream,0,1.04,span+.35,.146,.094,.23);
         face(0x9eaba4,0,0,.064,1.9,.098,.048);
         face(0x4b7381,0,.651,span,.39,.089,.036);
         const shutters=[0x36665e,0x8f4033,0x22516a][i%3];
         for(const s of [-1,1])face(shutters,s*(.5*span+.217),0,.355,1.94,.1,.145);
         if((i+j+k)%5===0){
           face(0x924736,0,-.64,span+.21,.39,.347,.48);
           face(0x566e26,0,-.367,span+.32,.29,.372,.61)
         }
       }
     }
     box(cream,x+side*w*.515,yy-1,z,1.14,.3,d*.96);
     box(cream,x,yy-1,z+dir*d*.513,w*.97,.3,1.09);
     if(front&&j%2){
       box(0x344254,x+side*(.5*w+.61),yy-.12,z,.075,.1,d*.93);
       box(0x344254,x,yy-.12,z+dir*(.5*d+.61),w*.93,.1,.075);
       for(let k=-5;k<=5;k++){
         box(0x344254,x+side*(.5*w+.61),yy-.52,z+k*d*.093,.076,.83,.073);
         box(0x344254,x+k*w*.093,yy-.52,z+dir*(.5*d+.61),.076,.83,.073)
       }
     }
   }
 }
 // Tapered coastal skerry plinth for lighthouses so the base shelves smoothly
 // beneath the waterline instead of cutting a flat octagonal edge across the sea.
 const skerry=new T.CylinderGeometry(.56,1.22,2,24,6),sp=skerry.attributes.position;
 for(let i=0;i<sp.count;i++){
   const x=sp.getX(i),y=sp.getY(i),z=sp.getZ(i),a=Math.atan2(z,x);
   const skirt=.92+.11*sin(a*3+y*1.4)+.065*cos(a*5-y*2.1)-.08*y*y;
   sp.setXYZ(i,x*skirt,y+.05*sin(a*4+y*2),z*skirt)
 }
 skerry.computeVertexNormals();
 function lighthouse(x,z,h){
   shoal(x,z,16,15);
   part(skerry,0x8d7866,x,water-1.35,z,13.4,4.8,12.8,[0,(x+z)*.03,0],sandstone);
   part(skerry,0x99806c,x,water+1.45,z,8.8,3.2,8.4,[0,(x-z)*.04,0],sandstone);
   for(let i=0;i<6;i++){
     const radius=3.8-i*.274;
     part(cylinder,i%2?red:cream,x,water+4+h*(i+.5)/6,z,radius,h/6,radius)
   }
   for(const [dy,r,a,c] of [[4,3.6,.77,black],[6,1.83,3.6,0xffe793],[8,2.79,.52,black]]){
     part(cylinder,c,x,water+h+dy,z,r,a,r,null,c===0xffe793)
   }
   for(let j=0;j<12;j++){
     const a=j*PI/6,y=water+h+5.54;
     part(cylinder,black,x+3.23*sin(a),y-.34,z+3.23*cos(a),.071,1.71,.071);
     box(black,x+3.24*sin(a),y+.52,z+3.24*cos(a),1.83,.126,.14,[0,a,0]);
     if(j%2)part(cylinder,black,x+1.87*sin(a),y+.46,z+1.87*cos(a),.098,3.65,.098)
   }
   for(let j=1;j<5;j++)for(const a of [0,PI/2,PI,-PI/2]){
     const d=3.79-j*.274;
     box(0x302f38,x+sin(a)*d,water+4+h*(j+.47)/6,z+cos(a)*d,.75,1.48,.14,[0,a,0])
   }
   part(cone,red,x,water+h+10,z,3,4,3);
   box(black,x,water+h+13,z,.15,4,.15);box(red,x+1.3,water+h+14.3,z,2.6,1.09,.18)
 }
 for(let j=0;j<80;j++){
   const a=j*PI/40,k=289+random()*94,h=12+random()*68;
   if(sin(a)>.77&&cos(a)>.304)continue;
   part(rock,j%2===0?0x996858:0xcf906e,62+sin(a)*k,-14,cos(a)*k,31+random()*48,h,42+random()*55,[.13,a,0],sandstone)
 }
 for(let j=0;j<101;j++){
   const a=random()*2*PI,k=135+random()*100,x=sin(a)*k+38,z=cos(a)*k;
   if(x>5&&x<200&&z>-105)continue;
   if(!clear(x,z,29))continue;
   const r=11+random()*16,h=5+random()*17+(k-135)*.29;
   shoal(x,z,r,r);
   // A broad shoulder under each house keeps the grass above the rock
   // without leaving a green cap balanced on the point of a boulder.
   part(rock,0xac7351,x,water-6,z,r,h+6,r,[0,a,0],sandstone);
   part(rock,0xc88961,x,water-5+(h-4)*.5,z,r*.93,h*.66+5,r*.93,[0,a+.3,0],sandstone);
   part(rock,0x698545,x,h+water-7.2,z,r*.79,4.9,r*.82);
   villa(x,z,h+water-5.1,10+random()*7,7+random()*16,9+random()*7,j);
   for(let k=0;k<7;k++){
     const b=a+PI*k*.28571;
     part(rock,[0x215848,0x417655,0x80983c][k%3],x+cos(b)*r*.53,h+water-4.2,z+sin(b)*r*.53,1.62,2.83+sin(b),1.83)
   }
 }
 // The arcade is cut into the sea wall. Recessed landings under the
 // arches line up with the ladders on the wet side of the quay.
 const crown=new T.TorusGeometry(1.91,.262,5,18,PI);
 const plaster=[0xebb16e,0xc16641,0x75a7a3,0xefd79d];
 function landing(x,z,angle,i){
   const post=(c,u,y,d,w,h,l)=>box(c,x+u*cos(angle)+d*sin(angle),y,z+d*cos(angle)-u*sin(angle),w,h,l,[0,angle,0]);
   post(0x765244,0,-6,0,6.3,10.61,.47);
   post(0xf5cf95,0,-.51,.22,6.29,.42,.84);
   post(0x3b2928,0,-7.75,.22,3.57,5.85,.18);
   part(cylinder,0x3b2928,x+.217*sin(angle),-4.84,z+.217*cos(angle),1.78,.184,1.78,[PI/2,angle,0,'YXZ']);
   part(crown,plaster[i%4],x+.41*sin(angle),-4.84,z+.41*cos(angle),1,1,1,[0,angle,0]);
   for(const s of [-1,1]){
     post(plaster[i%4],1.92*s,-7.81,.41,.45,6.08,.49);
     post(0x4b3832,s*2.85,-6.26,.395,.36,11.19,.36);
     post(0x263438,s*2.85,.189,.407,.072,1.14,.065);
     post(cream,s*2.85,-2.03,.4,.373,.24,.4)
   }
   for(let n=0;n<2;n++)post(0x263438,0,.34*n+.37,.407,6.28,.07,.067);
   for(let n=0;n<13;n++)post(0x594535,-1.52+n*.25,-7.61,.312,.227,5.29,.12);
   if(i%3===1){
     for(const s of [-1,1])post(steel,s*.365,-5.33,.95,.091,11.79,.105);
     for(let k=0;k<17;k++)post(steel,0,-.81-.586*k,.95,.716,.086,.097)
   }
 }
 yield;
 const steel=0x856348;
 for(let j=0;j<9;j++){
   const z=15-j*15;
   box(0xbd9a7b,-37,-7,z,50,13,15.2);
   villa(-32,z,-.5,15,14+random()*10,14,j+2,true,j===0?1:0);
   const row=20+random()*21;
   villa(-50,z,-.5,15,j===0?18.56:row,14,j,j<4,-1);
   if(j<5){
     const dye=[0xe84529,0x19796f,0xecaa34][j%3];
     for(let k=-6;k<=6;k++){
       const c=k%2?cream:dye;
       box(c,-58.96,3.68,z+k*.97,3.31,.19,1.01,[0,0,.293]);
       box(c,-60.51,2.97,z+k*.97,.16,.47,1)
     }
     for(const k of [-6,6])box(0x3f3c31,-60.39,1.29,z+k,.134,3.55,.142);
     palm(-61.08,0,z+4.36,10+2.47*(j%3),()=>.54)
   }
 }
 palm(-40.3,0,21.6,12.2,()=>.38);
 palm(-20.5,0,21.2,9.7,()=>.57);
 for(let k=0;k<8;k++)landing(-58.875+6.25*k,22.6,0,k);
 for(let k=0;k<21;k++)landing(-62,19.475-6.25*k,-PI/2,k+2);
 for(let j=0;j<14;j++){
   const p=road(62+j*13.5,-20);
   villa(p.v.x,p.v.z,-10,11,p.v.y+16+random()*13,12,j,true);
   const q=road(62+j*13.5,-11.8);
   const baseY=q.v.y-2.6,plinthH=Math.max(2,baseY-water+1.2);
   box(0xbd9a7b,q.v.x,baseY-plinthH*.5,q.v.z,2.1,plinthH,2.1);
   box(cream,q.v.x,baseY+.05,q.v.z,2.38,.34,2.38);
   palm(q.v.x,baseY+.12,q.v.z,8+random()*3)
 }
 // Basalt shelves with crumbling edges, topped with salt grass. Keep
 // the widest part behind the rail, even at the apex of the right bend.
 const bluff=new T.CylinderGeometry(1,1,2,36,32),bp=bluff.attributes.position;
 for(let i=0;i<bp.count;i++){
   const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i);
   const shale=.045*sin(y*27.+x*1.8+z*.83);
   const slab=.087*Math.tanh(2.2*sin(13*x+z*11+1.76*y));
   const r=1-shale-slab-.083*y-.12*y*y+.031*cos(y*39+x*7.);
   bp.setXYZ(i,x*r,y+.041*sin(x*5+z*3)+.014*sin(y*9+z*11),z*r)
 }
 bluff.computeVertexNormals();
 const shrub=new T.IcosahedronGeometry(1,1),flower=new T.IcosahedronGeometry(1);
 for(let j=0;j<18;j++){
   const s=length*(.47+j*.0126),p=road(s,18.9);
   const x=p.v.x,z=p.v.z,r=9.35+random()*1.16,h=16+random()*5,top=water-5+h;
   shoal(x,z,12,11);
   part(bluff,0xc18c63,x,water-5,z,r,h,10.57,[0,j*.479,0],sandstone);
   // Narrow detached strata beneath the verge. Keep the outer lip
   // behind the rail, even where the circuit is banked towards it.
   for(let k=0;k<5;k++){
     const f=k-2,b=3.19*f+.63*sin(j+k);
     const offset=7.82+.237*cos(4*j+k);
     const hx=x-p.right.x*offset+p.f.x*b,hz=z-p.right.z*offset+p.f.z*b;
     part(rock,k%2?0x9f6554:0xcf966a,hx,top-7.68+.94*cos(j*11+k),hz,1.9,5.41+1.53*sin(k+j),2.11,[.09,j*.38,.24],sandstone);
   }
   part(shrub,0x71973e,x,top-.61,z,7.73,1.43,8.3);
   for(let k=-4;k<=4;k++){
     const a=k*.247,sx=x-p.right.x*6.79*cos(a)+p.f.x*7.5*sin(a);
     const sz=z-p.right.z*6.79*cos(a)+p.f.z*7.5*sin(a);
     const sy=top-.21+.63*cos(k*5+j*13),b=1.2+.36*sin(k*9+j*4);
     part(shrub,[0x327442,0x45752b,0x80a93c][(k+4)%3],sx,sy,sz,1.54,b,1.63);
     if(k%2)for(let f=0;f<6;f++){
       const u=cos(2.74*f)*1.14,v=sin(2.74*f)*1.14;
       part(flower,[0xff6036,0xffdc74,0xff8787][(j+f)%3],sx+u,sy+.68*b,sz+v,.21,.23,.236)
     }
   }
   palm(x,top-.25,z,8+random()*7)
 }
 for(let j=0;j<28;j++){
   const s=length*(.437+j*.0068),p=road(s,-51+14*sin(3.74*j));
   const x=p.v.x,z=p.v.z,r=6+3*cos(j*4.14),h=r*(1.31+.57*cos(j*2.9));
   if(!clear(x,z,r+5)||(x>109&&x<218&&z>147))continue;
   shoal(x,z,r,r);
   part(rock,0xa66b4d,x,water-3,z,r,h,r,[.12,j,.09],sandstone);
   if(j%3!==2&&h>6)part(rock,0x729344,x,water+.79*h-3,z,r*.73,2.15,r*.67,[.068,j,0])
 }
 lighthouse(34,-78,27);lighthouse(156,92,21);lighthouse(-110,27,34);
 // Waterfront moorings and striped sails.
 const sailPos=[],sailColours=[],canvas=[],sailPaint=new T.Color();
 for(const [x,z,r] of [[23,-16,1],[29,-47,.82],[47,-39,.98],[75,-76,1.4],[93,-111,1.18],[134,-77,1.5],[55,57,1.28],[33,29,1],[-27,74,1.31],[20,152,1.52],[0,-210,1.73],[229,0,1.3],[78,218,1.5]]){
   if(!clear(x,z,5*r))continue;
   const y=water+1;shoal(x,z,5.35*r,12.4*r);
   part(hull,cream,x,y,z,5*r,4*r,12*r);
   part(hull,seaBlue,x,y+r,z,4.96*r,.58*r,11.8*r);
   box(cream,x,y+3*r,z,7*r,2*r,14*r);
   box(seaBlue,x,y+4*r,z,6*r,1.55*r,10*r);
   box(cream,x,y+5*r,z,7*r,.51*r,12*r);
   for(const side of [-1,1]){
     box(seaBlue,x,y+4.1*r,z+side*5.04*r,6.1*r,1.23*r,.16*r);
     for(let j=-2;j<=2;j++)box(cream,x+j*1.3*r,y+4.08*r,z+side*5.15*r,.09*r,1.29*r,.14*r);
     for(let j=-2;j<=2;j++)box(seaBlue,x+j*1.36*r,y+2.78*r,z+side*7.02*r,.79*r,.61*r,.12*r)
   }
   // Shrouds follow the mast all the way down to the gunwales.
   for(const a of [-1,1])box(0x625a48,x+a*2.01*r,y+12*r,z,.067*r,22.42*r,.067*r,[0,0,a*.181]);
   box(0xe54837,x+.972*r,y+22.54*r,z,1.94*r,.72*r,.07*r);
   for(const s of [-1,1]){
     for(let k=-3;k<=3;k++){
       box(0xf7e9d5,x+s*3*r,y+4*r,z+k*1.48*r,.12*r,1.52*r,.103*r);
       box(seaBlue,x+s*4.42*r,y+1.97*r,z+k*2.03*r,.09*r,1.48*r,.09*r)
     }
     box(seaBlue,x+s*4.42*r,y+2.72*r,z,.116*r,.1*r,12.32*r);
     for(let k=-1;k<=1;k++)part(cylinder,seaBlue,x+s*4.9*r,y+.21*r,z+k*3*r,.34*r,.09*r,.34*r,[0,0,PI/2])
   }
   box(black,x,y+14*r,z,.18,21*r,.18);
   for(const a of [-PI*.34,PI*.611]){
     for(const [k,from,to] of [[cream,0,4],[red,4,5],[cream,5,12],[red,12,13],[cream,13,17]]){
       // Cut the canvas into panels. Pull the two edges tight and leave
       // a belly towards the leeward side, with seams at each attachment.
       sailPaint.set(k);
       for(let j=0;j<8;j++)for(const i of [0,1,3,0,3,2]){
         const h=i>1?to:from,u=(j+(i&1))/8,w=7.4*(1-h/17);
         const bow=w*sin(u*PI)*.161*(a>0?1:-1);
         sailPos.push(x+(cos(a)*w*u+sin(a)*bow)*r,y+(h+6)*r,z+(cos(a)*bow-sin(a)*w*u)*r);
         canvas.push(u,h,bow*r*sin(a),bow*r*cos(a));
         const light=.72+.34*sin(.46+u*PI)-.12*(j%2);
         sailColours.push(sailPaint.r*light,sailPaint.g*light,sailPaint.b*light)
       }
     }
   }
   box(red,x+1.8,y+24*r,z,3.7,1.66,.23)
 }
 const sails=new T.BufferGeometry();
 sails.setAttribute('position',new T.Float32BufferAttribute(sailPos,3));
 sails.setAttribute('color',new T.Float32BufferAttribute(sailColours,3));
 sails.computeVertexNormals();
 sails.setAttribute('seams',new T.Float32BufferAttribute(canvas,4));
 const sailcloth=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 sailcloth.onBeforeCompile=s=>{
   s.uniforms.breeze=uniforms.time;
   s.vertexShader='uniform float breeze; attribute vec4 seams; varying vec2 panel;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     panel=seams.xy;
     float gust=sin(.22*position.x+.077*position.z+1.44*breeze);
     transformed.xz+=seams.zw*(.24*gust+.073*sin(11.*panel.x-3.7*breeze));
   `);
   s.fragmentShader='varying vec2 panel;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float taper=1.-panel.y/17.;
     vec2 hem=min(panel,vec2(1.,17.)-panel)*vec2(7.4*taper,1.);
     float tape=min(hem.x,hem.y);
     float thread=abs(fract(panel.y)-.5);
     float rib=1.-smoothstep(0.,.024+fwidth(panel.y),thread);
     float width=max(.006,fwidth(tape));
     outgoingLight*=1.-.26*(1.-smoothstep(.039,.068+width,tape))-.19*rib*(1.-smoothstep(.025,.19,width));
     outgoingLight+=vec3(.096,.074,.059)*diffuseColor.rgb*(.46+taper);
     #include <opaque_fragment>
   `)
 };
 scene.add(new T.Mesh(sails,sailcloth));
 // The pole edge is fixed. A passing racer pushes air out to the loose
 // edge, strongest on the side of the road where they actually passed.
 const bunting=new T.PlaneGeometry(1,1,10,2).translate(.5,0,0).rotateY(PI/2);
 const cloth=new T.MeshLambertMaterial({side:T.DoubleSide}),wake={value:new T.Vector4(0,0,0,0)},lapEnergy={value:0};
 cloth.onBeforeCompile=s=>{
   s.uniforms.breeze=uniforms.time;s.uniforms.wake=wake;s.uniforms.lapEnergy=lapEnergy;
   s.vertexShader='uniform float breeze, lapEnergy; uniform vec4 wake; varying vec3 stitch;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 mast=instanceMatrix[3].xyz;
     float pass=wake.w*(1.-smoothstep(2.,13.,distance(mast,wake.xyz)));
     float hype=1.+.58*lapEnergy;
     float roll=6.1*breeze*hype+.62*mast.x+.29*mast.z-8.*uv.x+2.*uv.y;
     float flap=sin(roll)+.23*sin(1.91*roll);
     transformed.x+=uv.x*(.12*hype*flap+pass*(.21*flap+.33*sign(dot(mast-wake.xyz,instanceMatrix[0].xyz))));
     transformed.y+=uv.x*(.037*hype*sin(roll*.82)-.078+.052*pass+.075*lapEnergy);
     stitch=vec3(uv,.84+.16*cos(roll)*uv.x);
   `);
   s.fragmentShader='uniform float lapEnergy; varying vec3 stitch;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 edge=min(stitch.xy,1.-stitch.xy);
     outgoingLight*=stitch.z*(.69+.39*smoothstep(.021,.041,min(edge.x,edge.y)));
     outgoingLight+=vec3(.13,.1,.035)*lapEnergy*stitch.x;
     #include <opaque_fragment>
   `)
 };
 function pennant(p,col){
   terrain.part(bunting,col,p.v.x,p.v.y,p.v.z,1,1.73,1.19,p.rot,cloth)
 }
 yield;
 // The crowd ripples in the direction of travel. Arms pivot at the shoulder,
 // each pair following the passing field with a slightly different delay.
 const stand=new T.Group(),supporters=batch(stand),arm=new T.SphereGeometry(.5,7,5).translate(0,.48,0);
 const fan=new T.SphereGeometry(1,9,6);
 const crowdTime={value:0},cheer={value:0},rowZ={value:0};
 scene.add(stand);
 for(let row=0;row<5;row++){
   const x=-9.3-row*1.52,y=1+row*1.19;
   // Treads cantilever a little beyond the riser. Iron rails follow the stairs.
   box(0x936145,x,y-.70,-8,1.57,1.31,61);
   box(0x7a4431,x,y-.18,-8,1.77,.23,61.15);
   box(0xf6c790,x,y,-8,1.81,.16,61.26);
   for(const side of [-1,1]){
     const z=-8+side*30.46;
     box(black,x,y+.51,z,.076,1.22,.076);
     if(row!==4)for(const h of [.56,1.11])box(h>1?cream:black,x-.76,y+h+.595,z,2,.069,.069,[0,0,-.664])
   }
   for(let j=0;j<42;j++){
     const z=21-j*1.43+random()*.29;
     if(random()<.16)continue;
     const seat=j+row*19;
     const shirt=[0x13758b,0xd63520,0xf8a33d,cream,0x544476,0x273c58,0xe76548,0xe4cd9d][(seat*29+row)%8];
     supporters.box(0x404552,x-.11,y+.188,z,.79,.26,.901);
     supporters.part(fan,shirt,x,y+.61,z,.428,.59,.425);
     supporters.part(fan,[0x784232,0xeaa66e,0xbe7d55,0x9c5b3b][(j+row)%4],x,y+1.26,z,.328,.348,.322);
     if(j%3){
       const cap=j%3===1?red:cream;
       supporters.part(fan,cap,x+.015,y+1.494,z,.347,.201,.35);
       supporters.part(fan,cap,x+.319,y+1.445,z,.239,.046,.301)
     }else supporters.part(fan,0x493135,x-.11,y+1.43,z,.291,.24,.355);
     supporters.part(fan,0x602121,x+.302,y+1.169,z,.037,.064,.08);
     for(const side of [-1,1]){
       supporters.part(fan,black,x+.304,y+1.289,z+.112*side,.031,.048,.033);
       supporters.part(arm,shirt,x+.063,y+.844,z+side*.303,.169,.643,.16,[side*.48,0,-.21]);
       supporters.box(0x29324a,x+.418,y+.25,z+.17*side,.587,.42,.283);
       supporters.part(fan,cream,x+.686,y+.142,z+.17*side,.188,.123,.137)
     }
   }
 }
 supporters.finish(17);
 const standsMaterial=new T.MeshLambertMaterial();
 standsMaterial.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{crowdTime,cheer,rowZ,lapEnergy});
   shader.vertexShader='uniform float crowdTime, cheer, rowZ, lapEnergy;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 seat=instanceMatrix[3].xyz;
     float span=25.+16.*lapEnergy;
     float pulse=cheer*(1.-smoothstep(2.,span,abs(rowZ-seat.z+.81*seat.x)));
     float roar=max(pulse,cheer*.42*lapEnergy);
     float speed=6.+2.4*lapEnergy;
     float bounce=sin(crowdTime*speed+floor(seat.z*.69)*2.+floor(seat.x)*4.);
     transformed.y+=roar*(.17+.15*bounce)*(1.+.34*lapEnergy)/length(instanceMatrix[1].xyz);
     #ifdef ARM
       float angle=1.63-(.94+.28*lapEnergy)*roar+(.47+.18*lapEnergy)*bounce;
       float h=transformed.y;
       transformed.x+=h*sin(angle)*3.8;
       transformed.y=h*cos(angle);
     #endif
   `)
 };
 const sleeves=standsMaterial.clone();sleeves.defines={ARM:1};sleeves.onBeforeCompile=standsMaterial.onBeforeCompile;
 for(const m of stand.children)m.material=m.geometry===arm?sleeves:standsMaterial;
 // Pile caps, inclined girders and riveted roof brackets run through each bay.
 const iron=0x243743,wood=0x9d6645,ochre=0xd4a679;
 const standFlagColours=[red,0xffca33,cream,0x1cd2c7];
 for(let j=0;j<=7;j++){
   const z=22.45-j*8.7;
   for(const x of [-9.71,-15.84]){
     const crown=x<-12?3.69:-.93;
     box(0x66504a,x,(crown-13)/2,z,.79,13+crown,.949);
     box(ochre,x,crown,z,1.39,.48,1.32);
     box(iron,x,water+.46,z,1.04,1.37,1.18)
   }
   box(iron,-12.55,1.43,z,9.81,.41,.33,[0,0,-.665]);
   box(iron,-16.19,6.97,z,.275,7.31,.24);
   box(iron,-13.06,9.31,z,10.83,.16,.144,[0,0,-.18]);
   box(iron,-14.55,8.77,z,3.7,.133,.147,[0,0,.429]);
   for(const y of [5.17,9.82,10.14])box(cream,-16.19,y,z,.308,.091,.308);
   if(j===7)break;
   box(iron,-8.18,8.49,z-4.35,.138,.19,8.72);
   // Grandstand banners hanging under the eaves, waving harder on the final lap.
   for(let b=0;b<2;b++){
     const bz=z-2.15-b*4.35;
     part(bunting,standFlagColours[(j*2+b)%4],-7.98,7.62,bz,1,1.36,1.15,[0,-PI*.5,0],cloth)
   }
   // A stitched fabric canopy sags as it spans the rafters.
   for(let k=0;k<8;k++){
     const u=(k+.5)/8,sag=.312*sin(PI*u);
     const sail=k===0||k===7?0xb62619:k===1||k===6?0xef5039:0xfff0c4;
     box(sail,-13.07,9.683-sag,z-u*8.7,10.18,.112,1.13,[.112*cos(PI*u),0,-.18]);
     box(sail,-8.08,8.642-sag,z-u*8.7,.096,.41,1.121,[.112*cos(PI*u),0,0]);
     box(cream,-8.04,8.442-sag,z-u*8.7,.112,.047,1.124,[.112*cos(PI*u),0,0])
   }
 }
 box(wood,-8.53,-.829,-8,.41,.78,61.74);
 for(let i=0;i<21;i++){
   const z=22.44-i*3.04;
   box(iron,-8.38,1.33,z,.091,1.65,.092);
   box(iron,-8.38,2.11,z-1.51,.108,.096,3.08);
   if(i%2===0&&i<20){
     // Cheering trackside rail flags along the front balustrade.
     box(black,-8.34,2.82,z,.055,1.42,.055);
     part(bunting,standFlagColours[(i/2)%4],-8.32,3.18,z,.9,1.02,.96,[0,-PI*.5+.18,0],cloth)
   }
 }
 for(let j=0;j<7;j++){
   const pz=23-j*13;
   box(0x9a8572,11.4,water-.4,pz,2.2,2.8,2.2);
   palm(11.4,-11.2,pz,18+random()*6)
 }
 // The first delivery comes from a packing bay beside the grid. Keep the
 // striped awning and its parcels behind the right-hand guardrail.
 const bay=pitExit-2;
 prop(bay,12,-5.87,7.8,11.84,10.7,seaBlue);
 for(const side of [-1,1])prop(bay+side*4.6,14.3,2.25,.34,4.52,.34,black);
 for(let j=-4;j<=4;j++){
   const paint=j%2?red:cream;
   prop(bay+j*1.15,12,4.53,7.8,.19,1.16,paint);
   prop(bay+j*1.15,8.14,4.22,.15,.51,1.16,paint)
 }
 for(const [offset,y,c] of [[-2,1,0x0cdac7],[0,1,0xffae15],[2,1,0x3aa6f6],[0,2.8,0xff6948]]){
   prop(bay+offset,9.76,y,1.82,1.8,1.82,c);
   prop(bay+offset,9.76,y,1.86,1.84,.16,cream);
   prop(bay+offset,9.76,y,1.86,.16,1.84,cream)
 }
 for(let j=0;j<6;j++){
   const x=[0,-4,3.8,-1.9,2.1,-4][j],s=-21+j*3.66;
   prop(s+1.62,x,.023,3.194,.035,.15,cream);
   for(const k of [-1,1])prop(s+.974,x+1.535*k,.023,.13,.035,1.41,cream);
 }
 function sign(s,text,w){
   const art=document.createElement('canvas');art.width=1024;art.height=128;
   const g=art.getContext('2d');g.fillStyle='#1b1a27';g.fillRect(0,0,1024,128);
   g.fillStyle='#fff4d8';g.textAlign='center';g.textBaseline='middle';
   g.font='bold italic 104px Georgia,serif';g.fillText(text,512,69,965);
   const map=new T.CanvasTexture(art);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   const panel=new T.Mesh(new T.PlaneGeometry(w,1.19),new T.MeshBasicMaterial({map,toneMapped:false}));
   const p=road(s-.53,0,7.426);panel.position.copy(p.v);panel.quaternion.copy(p.rot);scene.add(panel)
 }
 sign(0,'Mario Kart',9.12);sign(length*.35,'La Marina',9.12);sign(length*cape,'Cape Alto',9.12);sign(length*.803,'GTA 5.5',9.12);
 yield;
 const tunnel=gallery({T,scene,road,prop,length,noise:uniforms.noise.value});
 const balloons=[],panel=new T.SphereGeometry(7.1,3,12,0,PI*.2),basket=new T.CylinderGeometry(1,.83,1,8);
 for(let i=0;i<10;i++){
   const a=i*PI*.2,r=128+random()*124,x=62+r*sin(a),z=r*cos(a);
   const g=new T.Group(),h=24+random()*30,air=batch(g);
   for(let j=0;j<10;j++){
     air.part(panel,j%2?cream:[red,0x008489,0xf4981e][i%3],0,0,0,1,1.24,1,[0,j*PI*.2,0])
   }
   for(const [rad,y,b,c] of [[2.21,-8.76,2,red],[1.64,-11.4,2.6,0x7e4c36]]){
     air.part(basket,c,0,y,0,rad,b,rad)
   }
   air.finish();
   g.position.set(x,h,z);scene.add(g);balloons.push({g,h})
 }
 function animate(t,s,running,racer,finalLap=false,finished=false){
   uniforms.time.value=t;
   const p=racer.root.position;
   wake.value.set(p.x,p.y+1.34,p.z,running&&t?Math.min(1,racer.speed/44):0);
   const near=s-length*Math.round(s/length);
   crowdTime.value=t;rowZ.value=5-near;
   cheer.value=running&&t?1:0;
   const targetEnergy=running&&t?(finished?1.5:finalLap?1:0):0;
   lapEnergy.value+=(targetEnergy-lapEnergy.value)*.12;
   for(let i=0;i<balloons.length;i++){
     const b=balloons[i];
     b.g.position.y=b.h+Math.sin(i+t*.57)*1.62;
     b.g.rotation.y=t*.058
   }
 }
 const circuitMoods={
   default:{sunPos:[254,102,149],sunColor:0xffdfb0,sunIntensity:5.24,hemiSky:0xc0e4ff,hemiGround:0xffbf88,hemiIntensity:1.68,fogColor:0xffe3c6,skyTop:[.011,.452,.824],skyGlow:[1,.938,.809],seaFog:[.89,.886,.765],night:0},
   golden:{sunPos:[268,46,158],sunColor:0xffa04f,sunIntensity:4.95,hemiSky:0x8ea9e6,hemiGround:0xd98452,hemiIntensity:1.48,fogColor:0xf2ab74,skyTop:0x1e4280,skyGlow:0xffaa64,seaFog:0xe69f6e,night:.22},
   blue:{sunPos:[274,24,162],sunColor:0x7394d8,sunIntensity:1.85,hemiSky:0x4b6db0,hemiGround:0x624d66,hemiIntensity:1.15,fogColor:0x455a85,skyTop:0x11244d,skyGlow:0x7d657c,seaFog:0x3b4e73,night:.72},
   night:{sunPos:[-140,118,-120],sunColor:0x8eb0e6,sunIntensity:1.25,hemiSky:0x2c4276,hemiGround:0x322b42,hemiIntensity:.88,fogColor:0x1b2847,skyTop:0x060d24,skyGlow:0x1d2b4f,seaFog:0x172440,night:1}
 };
 function setRaw(target,val){
   if(Array.isArray(val))target.setRGB(val[0],val[1],val[2]);
   else if(typeof val==='number')target.setHex(val,T.LinearSRGBColorSpace)
 }
 function setAtmosphere(preset){
   const key=typeof preset==='string'?preset:(preset?.mode||preset?.id||'default');
   const base=circuitMoods[key]||circuitMoods.default;
   const m=preset&&typeof preset==='object'?{...base,...preset}:base;
   sun.position.set(m.sunPos[0],m.sunPos[1],m.sunPos[2]);
   sunlight.copy(sun.position).sub(sun.target.position).normalize();
   sun.color.setHex(m.sunColor);sun.intensity=m.sunIntensity;
   hemi.color.setHex(m.hemiSky);hemi.groundColor.setHex(m.hemiGround);hemi.intensity=m.hemiIntensity;
   scene.fog.color.setHex(m.fogColor);
   setRaw(uSkyTop.value,m.skyTop);setRaw(uSkyGlow.value,m.skyGlow);setRaw(uSeaFog.value,m.seaFog);
   uNight.value=m.night;
   sun.shadow.needsUpdate=true
 }
 return {animate,pennant,...tunnel,sunlight,noise:uniforms.noise.value,setAtmosphere}
}
