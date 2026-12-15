import {streetPlate} from './streetPlate.js';
import slabs from './surfaces/footpath.jpg';
import grit from './surfaces/pavement.jpg';
import shops from './surfaces/shopfronts.webp';
import horizon from './surfaces/yarra.webp';
import cloud from './surfaces/yarraSky.webp';

// Look down the Yarra at the last direct light from the west. The same
// vector drives the water, the glass, the street shadows and skyline.py.
export const sunlight=`
 const vec3 west=vec3(-1.,.254,.286);
 uniform sampler2D roofs;
 uniform float surveyed;
 vec3 cover(vec3 p){
   vec2 coords=vec2(p.x+1440.,576.-(p.z+.286*p.x))/2304.;
   return texture2D(roofs,clamp(coords,0.,1.)).rgb*(318.75*surveyed);
 }
 float clears(vec3 p){
   vec3 wall=cover(p+west*3.2);
   return smoothstep(-2.8,2.8,p.y+.82-wall.r);
 }
 vec3 air(vec3 d){
   float r=length(d-normalize(west));
   float glare=exp(-r*3.);
   vec3 dusk=mix(vec3(.83,.595,.469),vec3(2.1,1.11,.52),glare);
   return mix(dusk,vec3(.068,.213,.447),1.-exp(-max(d.y,0.)*4.3))+
     vec3(1.5,.77,.26)*exp(-r*11.);
 }
 uniform sampler2D clouds;
 uniform float cloudReady;
 vec3 atmosphere(vec3 d){
   vec3 b=normalize(west);
   float u=.59973+atan(d.z*b.x-d.x*b.z,d.x*b.x+d.z*b.z)*.159154943;
   float v=asin(clamp(d.y,-1.,1.))*.63662;
   float h=max(.004,v-.06682*(1.-smoothstep(.168,.78,v)));
   vec3 hdr=(exp2(texture2D(clouds,vec2(u,h)).rgb*(255./36.))-1.)/6.;
   hdr*=mix(vec3(.792,.563,.46),vec3(.345,.42,.611),smoothstep(.03,.416,h));
   hdr+=.052*vec3(1.,.86,.76);
   return mix(air(d),hdr,cloudReady);
 }
 vec3 mist(vec3 col,vec3 v){
   vec3 d=normalize(v);
   float len=length(v),warm=pow(max(0.,dot(d,normalize(west))),6.);
   vec3 ambient=mix(vec3(.303,.361,.465),vec3(.687,.501,.36),warm);
   return mix(col,ambient,1.-exp(-len*(.00039+warm*.00024)))+
    vec3(.22,.117,.05)*warm*(1.-exp(-len*.002));
 }
`;
export function evening(T,scene){
 const surveyed={value:0},roofs=streetPlate(T,horizon,new T.Texture(),()=>surveyed.value=1);
 const cloudReady={value:0},clouds=streetPlate(T,cloud,new T.Texture(),()=>cloudReady.value=1);
 clouds.wrapS=T.RepeatWrapping;
 const shared={roofs:{value:roofs},surveyed,clouds:{value:clouds},cloudReady,time:{value:0}};
 const mat=new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,
   uniforms:shared,
   vertexShader:`
     varying vec3 dir;
     void main(){
       dir=position;
       vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
       gl_Position=p.xyww;
     }`,
   fragmentShader:sunlight+`
     varying vec3 dir;
     void main(){
       vec3 d=normalize(dir),s=normalize(west);
       float r=length(s-d);
       vec3 sky=atmosphere(d);
       sky+=vec3(.38,.157,.067)*exp(-r*7.);
       gl_FragColor=vec4(sky,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const dome=new T.Mesh(new T.SphereGeometry(1,32,16),mat);
 dome.frustumCulled=false;dome.renderOrder=4;scene.add(dome);
 const key=new T.DirectionalLight(0xffd3a1,3.84);
 const fill=new T.HemisphereLight(0xb4d2fd,0xc1967f,1.41);
 const sun=new T.Vector3(-1,.254,.286).normalize();
 const right=new T.Vector3(sun.z,0,-sun.x).normalize();
 const vertical=new T.Vector3().crossVectors(sun,right);
 scene.add(key,key.target,fill);
 key.castShadow=true;
 const sh=key.shadow;
 sh.mapSize.set(1536,1536);sh.normalBias=.029;sh.bias=-.000096;
 Object.assign(sh.camera,{left:-37,right:37,bottom:-37,top:37,near:1,far:252});
 sh.camera.updateProjectionMatrix();
 sh.autoUpdate=false;
 let u=1e5,v=1e5,w=1e5,last=-1;
 function track(pos,time,moving){
   shared.time.value=time;
   const a=right.dot(pos),b=vertical.dot(pos),d=sun.dot(pos);
   // Keep the raster stationary until the player has passed the inner
   // rectangle. Moving tram and pedestrian shadows share the next refresh.
   if(Math.abs(a-u)>6||Math.abs(b-v)>5||Math.abs(d-w)>40){
     const size=74/1536;
     u=Math.round(a/size)*size;v=Math.round(b/size)*size;w=d;
     key.target.position.copy(right).multiplyScalar(u).addScaledVector(vertical,v).addScaledVector(sun,w);
     key.position.copy(key.target.position).addScaledVector(sun,135);
     sh.needsUpdate=true
   }
   if(moving&&time-last>=1/30-.001){sh.needsUpdate=true;last=time}
 }
 return {shared,track}
}

export function stone(T,uniforms){
 const mat=new T.MeshLambertMaterial();
 function texture(source){
   const map=streetPlate(T,source);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4;
   return {value:map}
 }
 const merchantsReady={value:0};
 const sheet=streetPlate(T,shops,new T.Texture(),()=>merchantsReady.value=1);
 sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
 const streets={tileMap:texture(slabs),roadMap:texture(grit),merchants:{value:sheet},merchantsReady};
 mat.uniforms=streets;
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms,streets);
   shader.vertexShader='attribute vec4 dye; varying vec4 tint; varying vec3 point; varying vec3 N;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     tint=dye;point=(modelMatrix*vec4(transformed,1.)).xyz;N=mat3(modelMatrix)*objectNormal;
     #include <project_vertex>`);
   shader.fragmentShader=sunlight+'uniform sampler2D tileMap,roadMap,merchants; uniform float merchantsReady; varying vec4 tint; varying vec3 N; varying vec3 point;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=normalize(N),d=normalize(point-cameraPosition);
     float direct=clears(point);
     vec3 surface=reflectedLight.indirectDiffuse+.019;
     surface+=direct*reflectedLight.directDiffuse;
     float grain=fract(dot(vec3(.3183,.3678,.5236),floor(point*93.)));
     grain=fract(grain*40.711)*.12+.94;
     vec3 r=reflect(d,n);
     float edge=pow(1.-clamp(dot(-d,n),0.,1.),4.);
     float sparkle=pow(max(dot(normalize(west),r),.0),88.);
     outgoingLight=tint.rgb*surface*mix(grain,1.,smoothstep(6.,25.,length(point-cameraPosition)));
     outgoingLight+=.016*air(r)*edge+sparkle*tint.rgb*direct*.23;
     if(tint.w>.5&&tint.w<1.5)outgoingLight=tint.rgb*2.36;
     if(tint.w>1.5&&tint.w<2.5){
       float grid=dot(point,vec3(.841,0.,1.));
       float dent=.011*sin(grid*5.6)*sin(6.4*point.y);
       float sky=smoothstep(.065,.192,r.y+dent-.043*sin(12.4*r.x)-.112*abs(cos(21.*r.z)));
       float blinds=1.-.28*step(.86,fract(point.y*3.65))*(1.-smoothstep(8.,47.,length(point-cameraPosition)));
       vec3 light=min(vec3(3.),atmosphere(normalize(r+vec3(.0,dent,0.))))*mix(.057,.416,sky)*blinds;
       outgoingLight=outgoingLight*.48+light*(.337+.528*edge)+sparkle*direct*vec3(3.,2.2,1.1);
     }
     if(tint.w>2.5&&tint.w<4.5){
       vec2 coord=point.xz;
       vec2 uv=coord/vec2(1.22,.624);
       vec2 dd=fwidth(uv);
       float len=length(point-cameraPosition);
       bool road=tint.w>3.5;
       vec3 photo=road?texture2D(roadMap,coord*.167).rgb:texture2D(tileMap,coord*.28).rgb;
       float scratch=photo.r;
       vec2 sep=.5-abs(fract(uv+vec2(.5*mod(floor(uv.y),2.),.0))-.5);
       vec2 grout=1.-smoothstep(vec2(.003),vec2(.007)+dd*.61,sep);
       float joint=road?1.:1.-.41*max(grout.x,grout.y)*(1.-smoothstep(6.,29.,len));
       vec3 halfEye=normalize(normalize(west)-d);
       float light=max(dot(n,halfEye),0.);
       float gloss=pow(light,19.)*.17+pow(light,249.)*.47;
       float paving=fract(dot(floor(uv),vec2(.4132,.7233)));
       vec3 base=outgoingLight*(.51+scratch*(road?1.56:1.18))*(road?1.:.916+.158*paving);
       float shadow=clamp(dot(reflectedLight.directDiffuse,vec3(.33))*1.95,0.,1.);
       vec3 streak=gloss*direct*shadow*vec3(1.,.686,.32)*(.51+scratch);
       outgoingLight=(base+streak+air(r)*.117*edge)*joint;
     }
     if(tint.w>4.5){
       // Intersect the view ray with the back, sides, ceiling and floor of
       // a recessed shop. The reflected street stays on the glass itself.
       float id=floor(tint.w-4.49);
       vec2 ray=vec2(dot(d,vec3(n.z,0.,-n.x)),d.y)/max(.016,-dot(n,d));
       float w=tint.y*.5;
       vec2 start=vec2(tint.x,point.y-10.505);
       vec2 farWall=(vec2(ray.x>=0.?w:-w,ray.y>=0.?3.699:0.)-start);
       vec2 stopAt=abs(farWall)/max(abs(ray),.001);
       float deep=min(2.582,min(stopAt.x,stopAt.y));
       vec2 q=start+ray*deep;
       vec2 bit=vec2(.5+.5*q.x/w,q.y/3.699);
       float side=1.-smoothstep(2.48,2.582,deep);
       float up=step(stopAt.y,stopAt.x)*side;
       float breadth=1.-deep/2.582;
       bit.x-=sign(q.x)*breadth*.319*(side-up);
       bit.y+=sign(1.8-q.y)*breadth*.286*up;
       vec2 tile=vec2(mod(id,3.),3.-floor(id/3.));
       vec2 st=(tile+clamp(bit,vec2(.017,.027),vec2(.983,.973)))/vec2(3.,4.);
       vec3 display=texture2D(merchants,st).rgb;
       vec3 dusk=vec3(.256,.149,.081)*(.54+.32*sin(q.x*1.737));
       display=mix(dusk,display,merchantsReady);
       float seam=1.-smoothstep(.003,.072,min(min(bit.x,1.-bit.x),min(bit.y,1.-bit.y)));
       display*=mix(1.731,.671,side)*(1.-.572*seam)*(1.-up*.692);
       float spot=abs(fract(q.x*.459)-.51);
       display+=vec3(1.,.524,.226)*up*step(1.8,q.y)*(1.-smoothstep(.041,.081,spot));
       float fresnel=.024+.82*pow(1.-min(1.,abs(dot(n,d))),4.);
       float uvStreet=dot(point,vec3(n.z,0.,-n.x));
       float posts=smoothstep(.047,.064,abs(fract((uvStreet+ray.x*2.343)*.314)-.5));
       float sun=pow(max(0.,dot(normalize(west),r)),180.)*direct;
       vec3 across=mix(vec3(.061,.042,.032),vec3(.128,.188,.216),posts);
       vec3 sky=mix(across,air(r),smoothstep(.036,.277,r.y));
       outgoingLight=mix(display,sky,fresnel)+vec3(.013,.017,.019)+sun*vec3(1.,.68,.37);
     }
     if(point.x>17.2&&point.x<167.&&abs(point.z+794.047)<5.33&&point.y<16.8&&tint.w<4.5){
       float corner=abs(point.z+794.047);
       float bulbs=abs(fract((point.x-31.47)/15.711+.5)-.5)*15.711;
       float lit=1.-smoothstep(.124,4.115,bulbs);
       float leak=(1.-smoothstep(.377,3.627,4.792-corner))*(1.-smoothstep(1.15,5.132,point.y-10.5));
       float weave=.742+.258*cos(point.x*.697);
       outgoingLight+=vec3(.553,.207,.045)*(leak*weave+.271*lit)*(.168+tint.rgb)*.778;
     }
     if(point.z< -65.&&point.z> -165.&&point.x< -10.&&point.x> -14.69&&point.y>10.38&&point.y<15.385){
       float window=1.-smoothstep(.91,2.64,abs(mod(point.z+70.557,5.34)-2.67));
       float spill=1.-smoothstep(.24,3.33,point.x+14.39);
       outgoingLight+=tint.rgb*vec3(1.,.575,.241)*spill*(.146+.695*window);
     }
     outgoingLight=mist(outgoingLight,point-cameraPosition);
     #include <opaque_fragment>`)
 };
 return mat
}
