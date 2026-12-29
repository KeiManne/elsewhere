import {streetWater,surfaceWake} from './streetWater.js';
import {trackFinish} from './trackBed.js';
import {streetLamps,streetGloss} from './streetGloss.js';
import lamps from './surfaces/melbourne-lights.webp';
import {kiln,firedClay} from './kiln.js';
import {streetPlate} from './streetPlate.js';
import slabs from './surfaces/footpath.jpg';
import grit from './surfaces/pavement.jpg';
import lane from './surfaces/celestial.webp';
import shops from './surfaces/shopfronts.webp';
import horizon from './surfaces/yarra.webp';
import cloud from './surfaces/yarraSky.webp';

// Look down the Yarra at the last direct light from the west. The same
// vector drives the water, the glass, the street shadows and skyline.py.
export const sunlight=`
 const vec3 west=vec3(-1.,.254,.286);
 uniform sampler2D roofs;
 uniform float surveyed,uNight;
 uniform vec3 uSkyTint,uMistTint;
 vec2 cover(vec3 p){
   vec2 coords=vec2(p.x+1440.,576.-(p.z+.286*p.x))/2304.;
   return texture2D(roofs,clamp(coords,0.,1.)).rg*(318.75*surveyed);
 }
 float clears(vec3 p){
   vec2 wall=cover(p+west*3.2);
   return smoothstep(-2.8,2.8,p.y+.82-wall.r);
 }
 vec3 air(vec3 d){
   float r=length(d-normalize(west));
   float glare=exp(-r*3.)*(1.-.85*uNight);
   vec3 dusk=mix(vec3(.83,.595,.469),vec3(2.1,1.11,.52),glare);
   return (mix(dusk,vec3(.068,.213,.447),1.-exp(-max(d.y,0.)*4.3))+
     vec3(1.5,.77,.26)*exp(-r*11.)*(1.-.85*uNight))*uSkyTint;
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
   hdr*=uSkyTint;
   return mix(air(d),hdr,cloudReady);
 }
 vec3 mist(vec3 col,vec3 v){
   vec3 d=normalize(v);
   float len=length(v),warm=pow(max(0.,dot(d,normalize(west))),6.)*(1.-.8*uNight);
   vec3 ambient=mix(vec3(.303,.361,.465),vec3(.687,.501,.36),warm)*uMistTint;
   return mix(col,ambient,1.-exp(-len*(.00039+warm*.00024)))+
    vec3(.22,.117,.05)*warm*(1.-exp(-len*.002));
 }
`;
export function evening(T,scene){
 const surveyed={value:0},roofs=streetPlate(T,horizon,new T.Texture(),()=>surveyed.value=1);
 // The survey stores height in red and skyline occlusion in green.
 // Discard blue and alpha at upload, including their full mip chain.
 roofs.userData.exact=true;roofs.format=T.RGFormat;
 roofs.generateMipmaps=false;roofs.minFilter=T.LinearFilter;
 const cloudReady={value:0},clouds=streetPlate(T,cloud,new T.Texture(),()=>cloudReady.value=1);
 clouds.wrapS=T.RepeatWrapping;
 // The sky is already soft. Keep the full horizon but save the 3 MiB
 // mip chain on the phone, where the tram interior also has to fit.
 if(scene.userData.touchAuto||scene.userData.lowPower){
   clouds.generateMipmaps=false;clouds.minFilter=T.LinearFilter
 }
 const shared={roofs:{value:roofs},surveyed,clouds:{value:clouds},cloudReady,time:{value:0},
   uSkyTint:{value:new T.Vector3(1,1,1)},uMistTint:{value:new T.Vector3(1,1,1)},uNight:{value:0}};
 streetLamps(T,shared,lamps,0,-205,0,-339,12);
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
       sky+=vec3(.38,.157,.067)*exp(-r*7.)*(1.-.85*uNight)*uSkyTint;
       if(uNight>.01){
         vec3 sc=floor(d*240.);
         float ss=fract(sin(dot(sc,vec3(27.1,373.72,44.5)))*7942.2);
         sky+=vec3(.82,.88,1.)*uNight*smoothstep(.9975,.9995,ss)*smoothstep(.08,.45,d.y);
       }
       gl_FragColor=vec4(sky,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const dome=new T.Mesh(new T.SphereGeometry(1,32,16),mat);
 dome.frustumCulled=false;dome.renderOrder=4;scene.add(dome);
 const key=new T.DirectionalLight(0xffd3a1,3.84);
 const fill=new T.HemisphereLight(0xb4d2fd,0xc1967f,1.41);
 // The security lamp over the roller door lights moving actors as well
 // as the masonry. It stays in the light list when the alley is empty.
 const flood=new T.PointLight(0xffcf95,18,8);
 flood.position.set(117.009,14.29,-857.28);scene.add(flood);
 const sun=new T.Vector3(-1,.254,.286).normalize();
 const right=new T.Vector3(sun.z,0,-sun.x).normalize();
 const vertical=new T.Vector3().crossVectors(sun,right);
 scene.add(key,key.target,fill);
 key.castShadow=true;
 const sh=key.shadow,shadowSize=scene.userData.touchAuto||scene.userData.lowPower?1024:1536;
 sh.mapSize.set(shadowSize,shadowSize);sh.normalBias=.029;sh.bias=-.000096;
 Object.assign(sh.camera,{left:-37,right:37,bottom:-37,top:37,near:1,far:252});
 sh.camera.updateProjectionMatrix();
 sh.autoUpdate=false;
 let u=1e5,v=1e5,w=1e5,last=-1;
 function track(pos,time,moving){
   shared.time.value=time;
   scene.userData.shadowUpdated=false;
   const a=right.dot(pos),b=vertical.dot(pos),d=sun.dot(pos);
   // Keep the raster stationary until the player has passed the inner
   // rectangle. Moving tram and pedestrian shadows share the next refresh.
   if(Math.abs(a-u)>6||Math.abs(b-v)>5||Math.abs(d-w)>40){
     const size=74/shadowSize;
     u=Math.round(a/size)*size;v=Math.round(b/size)*size;w=d;
     key.target.position.copy(right).multiplyScalar(u).addScaledVector(vertical,v).addScaledVector(sun,w);
     key.position.copy(key.target.position).addScaledVector(sun,135);
     sh.needsUpdate=true;scene.userData.shadowUpdated=true
   }
   const period=scene.userData.lowPower?1/12:scene.userData.touchAuto?1/15:1/30;
   if(moving&&time-last>=period-.001){sh.needsUpdate=true;scene.userData.shadowUpdated=true;last=time}
 }
 return {shared,track,key,fill}
}

export function stone(T,uniforms,lowPower=false){
 const mat=new T.MeshLambertMaterial();
 mat.userData.byteDye=true;
 function texture(source){
   const map=streetPlate(T,source);
   map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=lowPower?4:8;
   return {value:map}
 }
 const merchantsReady={value:0};
 const sheet=streetPlate(T,shops,new T.Texture(),()=>merchantsReady.value=1);
 sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4;
 const pasted={value:0},paper=streetPlate(T,lane,new T.Texture(),()=>pasted.value=1);
 paper.colorSpace=T.SRGBColorSpace;paper.anisotropy=4;
 const water=streetWater();
 mat.water=water;
 const streets={...water.uniforms,brickwork:{value:kiln(T)},paper:{value:paper},pasted,tileMap:texture(slabs),roadMap:texture(grit),merchants:{value:sheet},merchantsReady};
 mat.uniforms=streets;
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms,streets);
   shader.vertexShader='attribute vec4 dye; varying vec4 tint; varying vec3 point; varying vec3 N;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     tint=dye;
     if(dye.w>=128.){
       vec3 c=dye.rgb/255.;
       tint=vec4(mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,lessThanEqual(c,vec3(.04045))),dye.w-128.);
     }
     point=(modelMatrix*vec4(transformed,1.)).xyz;N=mat3(modelMatrix)*objectNormal;
     #include <project_vertex>`);
   shader.fragmentShader=sunlight+streetGloss+surfaceWake+firedClay+'uniform sampler2D tileMap,roadMap,merchants,paper; uniform float merchantsReady,pasted; varying vec4 tint; varying vec3 N; varying vec3 point;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=normalize(N),d=normalize(point-cameraPosition);
     float puddle=0.;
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
       float view=streetReady*(1.-smoothstep(21.,47.,length(point-cameraPosition)))*(1.-smoothstep(16.,31.,point.y));
       if(view>.001)light=mix(light,streetView(point,normalize(r+vec3(.0,dent,0.)),1.62)*blinds,view*.87);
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
       vec2 relief=(photo.gb-.5)*(road?1.47:2.15)*(1.-smoothstep(13.,48.,len));
       vec3 facet=normalize(n+vec3(relief.x,0.,relief.y));
       vec3 glint=reflect(d,facet);
       float fresnel=pow(1.-clamp(dot(-d,facet),0.,1.),4.);
       vec2 sep=.5-abs(fract(uv+vec2(.5*mod(floor(uv.y),2.),.0))-.5);
       vec2 grout=1.-smoothstep(vec2(.003),vec2(.007)+dd*.61,sep);
       float joint=road?1.:1.-.41*max(grout.x,grout.y)*(1.-smoothstep(6.,29.,len));
       vec3 halfEye=normalize(normalize(west)-d);
       float light=max(dot(facet,halfEye),0.);
       float gloss=pow(light,19.)*.17+pow(light,249.)*.47;
       float paving=fract(dot(floor(uv),vec2(.4132,.7233)));
       vec3 base=outgoingLight*(.51+scratch*(road?1.56:1.18))*(road?1.:.916+.158*paving);
       float shadow=clamp(dot(reflectedLight.directDiffuse,vec3(.33))*1.95,0.,1.);
       vec3 streak=gloss*direct*shadow*vec3(1.,.686,.32)*(.51+scratch);
       float pit=max(0.,dot(facet,normalize(west)))-max(0.,dot(n,normalize(west)));
       outgoingLight=(base*(1.+pit*(.42+.89*direct))+streak+air(glint)*.117*fresnel)*joint;
     }
     if(tint.w>31.5&&tint.w<33.5){
       bool lane=tint.w>32.5;
       // Bluestone in the lane. Brick courses follow the street around each corner.
       vec2 wall=abs(n.x)>.56?point.zy:point.xy;
       vec2 uv=lane?point.zx:wall;
       vec3 aggregate=texture2D(roadMap,uv*.47).rgb;
       vec3 patina=texture2D(tileMap,uv*vec2(.113,.251)).rgb;
       float chips=aggregate.r,rough=patina.r;
       float low=point.y-10.483;
       if(lane){
         vec2 index=uv/vec2(.335,.182);
         vec2 bevel=fwidth(index);
         index.x+=mod(floor(index.y),2.)*.5;
         float a=fract(sin(dot(floor(index),vec2(51.11,17.178)))*482.31);
         float nick=(chips-.464)*.081;
         vec2 edgeDistance=.5-abs(fract(index)-.5)+vec2(nick*.73,nick);
         vec2 span=vec2(.042,.079);
         vec2 seam=1.-smoothstep(span*.369,span+bevel*.453,edgeDistance);
         float dist=1.-smoothstep(.47,1.226,bevel.y);
         float line=max(seam.x,seam.y)*dist;
         vec2 bevelSlope=(1.-smoothstep(span,span*2.+bevel,edgeDistance))*sign(fract(index)-.5);
         vec2 chipslope=(aggregate.gb-.5)*1.17+(patina.gb-.5)*1.58;
         float wet=clamp((rough-.421)*5.+.391,0.,1.);
         vec2 roll=vec2(0.);
         if(tapCount>0&&wet>.2&&dist>.1)roll=wakeSlope(point.xz)*wet*(1.-.89*line)*dist;
         vec2 slope=(chipslope+.32*bevelSlope)*dist+.198*roll.yx;
         vec3 bump=vec3(slope.y,0.,slope.x);
         n=normalize(n+bump);
         vec3 specular=reflect(d,n);
         float scale=.935+.186*a;
         vec3 mixed=outgoingLight*scale*(.571+rough*.849)*(1.+dot(bump,vec3(-.41,.72,.27)));
         mixed*=.67+chips*.663;
         mixed+=abs(dot(roll,vec2(.86,.51)))*vec3(.081,.087,.11);
         float glaze=pow(1.-clamp(dot(-d,n),0.,1.),4.);
         puddle=wet*(.19+.61*glaze)*(1.-.89*line)*dist;
         mixed+=vec3(.064,.088,.132)*wet*(.22+glaze)*(.832+chips*.3);
         vec3 lamp=vec3(117.009,14.29,-857.28)-point;
         mixed+=vec3(1.,.62,.32)*wet*pow(max(0.,dot(specular,normalize(lamp))),53.)*17./dot(lamp,lamp);
         outgoingLight=mixed*(1.-.53*line);
       }else{
         vec2 slope;
         vec3 clay=brickFace(wall,tint.rgb,slope);
         vec3 bump=abs(n.x)>.56?vec3(0.,slope.y,slope.x):vec3(slope,0.);
         float sidelight=dot(normalize(n+bump)-n,normalize(west));
         vec3 mixed=clay*surface*max(.3,1.+sidelight*(.63+direct*.56));
         float streaks=texture2D(roadMap,uv*vec2(.56,.061)).r;
         float grime=clamp(.42+.76*rough+.597*(streaks-.394),.27,1.253);
         mixed*=grime*(.49+.51*smoothstep(.11,.96,(rough+.534)*low));
         mixed*=1.-.196*max(0.,sin(10.74*uv.x-1.3)*rough)*smoothstep(.75,3.,low);
         outgoingLight=mixed;
       }
     }
     ${trackFinish}
     else if(tint.w>47.5){
       // Flinders Street faces diagonally across the junction.
       vec2 delta=point.xz+vec2(33.56,188.19);
       vec3 q=vec3(-(delta.x+delta.y)*.707107,point.y-10.5,(delta.x-delta.y)*.707107);
       float near=1.-smoothstep(10.,39.,length(point-cameraPosition));
       vec2 uv=vec2(q.x+(abs(n.x)-abs(n.z))*.1,n.y>.6?q.z:q.y);
       vec3 grit=texture2D(roadMap,uv*.568+q.z*.024).rgb;
       vec3 patina=texture2D(tileMap,uv*.326).rgb;
       float gritValue=grit.r*.65+patina.r*.35;
       if(tint.w<48.5){
         float local=abs(q.x);
         float line=mod(q.x+1.573,1.573);
         float aa=fwidth(q.x);
         float kerf=1.-smoothstep(.002,.007+aa*.67,min(line,1.573-line));
         float cut=mod(4.084-q.z,.389);
         float back=n.y>.6?smoothstep(.217,.391,cut):.51;
         float wear=1.-smoothstep(.031,.246,cut+.047*(grit.r-.42));
         float gap=min(abs(local-1.71),abs(local-5.72));
         float foot=1.-smoothstep(.034,.226,length(vec2(gap,cut-.195)));
         float shadow=max(foot,.31*(1.-smoothstep(.01,.233,gap)))*step(.5,q.z);
         vec3 rock=outgoingLight*(.471+1.321*gritValue)*(1.-.52*kerf*near);
         rock*=1.-.216*back-.451*shadow;
         outgoingLight=rock+(.081*edge+.123*wear)*(air(r)*.37+vec3(.061,.047,.029))*max(n.y,.1);
       }else if(tint.w<49.5){
         vec3 refl=normalize(r+.147*near*(grit-.5));
         vec3 reflected=mix(air(refl),streetView(point,refl,.87+gritValue),streetReady*near);
         float stripe=pow(max(0.,1.-abs(refl.y-.17)),13.);
         outgoingLight=tint.rgb*((.228+.524*edge)*min(reflected,vec3(2.7))+.191*stripe+.016+2.26*sparkle*direct)
            +outgoingLight*(.42+.53*gritValue);
       }else{
         vec2 seam=uv*vec2(.923,2.144);
         seam.x+=.5*mod(floor(seam.y),2.);
         vec2 gap=1.-smoothstep(vec2(.002),.014+fwidth(seam),.5-abs(fract(seam)-.5));
         float lime=fract(dot(floor(seam),vec2(.1343,.7211)));
         outgoingLight*=.501+.845*gritValue+.238*lime-.29*max(gap.x,gap.y)*near;
         outgoingLight+=.013*edge*air(r);
       }
     }else if(tint.w>46.5){
       // Ironbark slats run across the berth. The coping runs with the river.
       vec2 q=mat2(.9784544,-.2064629,.2064629,.9784544)*point.xz;
       bool cap=point.y>2.;
       vec2 uv=cap?q.yx:q;
       float split=cap?0.:floor((q.x+112.0)/.314);
       float variation=fract(split*2.419);
       vec2 tanUV=uv*vec2(1.5,.126)+variation;
       float grain=texture2D(roadMap,tanUV).r;
       float strip=texture2D(tileMap,tanUV*vec2(2.2,.58)).r;
       float weather=smoothstep(.37,.57,strip*.61+grain*.39);
       outgoingLight*=.41+.96*grain+.39*variation;
       outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.26,.59,.15))*vec3(.97,1.,1.057),.59*weather);
       outgoingLight+=air(r)*(.032+.181*edge)*(.64+grain)*(cap?1.:.55);
       outgoingLight+=vec3(.117,.093,.062)*sparkle;
     }else if(tint.w>37.5){
       // Zinc folded to meet the stone. Keep the seams at physical scale.
       vec2 wall=vec2(point.x*n.z-point.z*n.x,point.y);
       vec3 fine=texture2D(tileMap,wall*.281).rgb;
       vec2 cell=wall*vec2(.89,.421);
       vec2 seam=smoothstep(vec2(.946),vec2(.999),2.*abs(fract(cell)-.5));
       seam*=1.-smoothstep(.004,.083,fwidth(cell));
       float joint=max(seam.x,seam.y);
       outgoingLight=outgoingLight*(.52+fine.r-.44*joint)+tint.rgb*.081*edge*(1.-joint);
     }else if(tint.w>36.5){
       // The track lamps pick up the linen wall behind each print.
       vec2 b=vec2(mod(point.x-18.923,4.455)-2.2275,point.y-12.42);
       float beam=1.-smoothstep(1.58,2.67,length(b*vec2(1.,1.31)));
       outgoingLight=tint.rgb*vec3(.88,.71,.55)*(.22+beam)*grain;
     }else if(tint.w>35.5){
       // The same exfoliating bark, measured from the appropriate street level.
       vec2 uv=vec2(point.x+point.z*.577,point.y);
       vec3 fine=texture2D(roadMap,uv*vec2(.773,.315)).rgb;
       float bark=texture2D(tileMap,vec2(point.x-point.z*1.214,point.y)*vec2(.168,.13)).r;
       float flake=smoothstep(.436,.616,bark+.32*(fine.r-.467));
       float worn=.58+.73*fine.r+.21*(fine.g-fine.b);
       float height=point.y-(point.z< -224.?10.5:2.56);
       float fork=smoothstep(1.83,3.7,height);
       outgoingLight*=mix(vec3(.45,.51,.432),vec3(1.38,1.41,1.273),flake)*worn*(1.-.57*fork);
       outgoingLight*=.46+.54*smoothstep(.0,.46,height);
     }else if(tint.w>33.5){
       bool shutter=tint.w<34.5;
       vec2 origin=shutter?vec2(-808.668,12.005):vec2(-830.764,12.283);
       vec2 scale=shutter?vec2(3.957,2.978):vec2(3.281,1.892);
       vec2 uv=clamp((point.zy-origin)/scale+.5,.01,.99);
       vec2 st=vec2(uv.x,(uv.y+(shutter?1.:0.))*.5);
       vec3 photo=texture2D(paper,st).rgb;
       float weather=texture2D(roadMap,point.zy*.673).r;
       float rag=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
       float edgePaper=shutter?1.:smoothstep(.026,.089,rag+.183*(weather-.51));
       vec3 ink=mix(tint.rgb*.64,photo*(shutter?1.28:1.),edgePaper);
       outgoingLight=mix(outgoingLight,ink*surface,pasted);
     }
     if(point.z< -799.&&point.x>113.&&point.x<139.6&&point.z> -858.&&(tint.w<.5||tint.w>31.5)){
       vec3 wx=vec3(118.,10.481,-827.)-point;
       float u=wx.x,v=wx.z,h=-wx.y;
       float rim=(.337+.663*smoothstep(.105,2.9,min(2.139+u,2.41-u)+h*.45));
       if(h<.19&&point.x>119.9&&v>1.9&&v<5.24)rim=.716;
       float sky=smoothstep(-3.,14.,h);
       vec3 old=outgoingLight*mix(rim,1.,sky);
       vec3 glow=tint.rgb;
       vec3 light=vec3(0.);
       vec3 lamps=point-vec3(117.366,14.104,-807.933);
       vec3 kitchen=point-vec3(119.385,13.004,-827.35);
       vec3 diner=point-vec3(115.67,13.373,-833.431);
       vec3 service=point-vec3(125.35,13.331,-822.633);
       vec3 flood=point-vec3(117.009,14.29,-857.28);
       vec3 windowBay=point-vec3(119.7,12.77,-841.101);
       light+=vec3(.94,.58,.283)*10.8*max(.04,dot(n,normalize(-flood)))/(1.+dot(flood,flood));
       light+=vec3(1.,.548,.221)*6.3*max(.04,dot(n,normalize(-windowBay)))/(1.+dot(windowBay,windowBay));
       light+=vec3(.82,.45,.193)*5.13*max(.14,dot(n,normalize(-kitchen)))/(1.+dot(kitchen,kitchen));
       light+=vec3(.85,.499,.154)*6.63*max(.16,dot(n,normalize(-diner)))/(1.+dot(diner,diner));
       light+=vec3(.425,.573,.862)*(4./(2.+dot(lamps,lamps))+5./(2.+dot(service,service)));
       outgoingLight=old+glow*light;
       if(tint.w>32.5&&tint.w<33.5){
         float z=point.z+827.35;
         float reflection=exp(-abs(z)*2.7)*smoothstep(115.24,119.71,point.x);
         float windows=exp(-abs(point.z+833.27)*1.34)*(1.-smoothstep(114.79,119.43,point.x));
         outgoingLight+=vec3(.331,.184,.061)*(windows+.81*reflection)*(.4+grain)*texture2D(roadMap,point.xz*.72).r;
       }
     }
     if(tint.w>4.5&&tint.w<31.5){
       // Intersect the view ray with the back, sides, ceiling and floor of
       // a recessed shop. The reflected street stays on the glass itself.
       float id=floor(tint.w-4.49);
       vec2 ray=vec2(dot(d,vec3(n.z,0.,-n.x)),d.y)/max(.016,-dot(n,d));
       float w=tint.y*.5;
       vec2 start=vec2(tint.x,point.y-10.505);
       vec2 farWall=(vec2(ray.x>=0.?w:-w,ray.y>=0.?3.699:0.)-start);
       vec2 stopAt=abs(farWall)/max(abs(ray),.001);
       bool kiosk=point.x< -14.45&&point.x> -14.7&&point.z> -170.&&point.z< -65.;
       float recess=kiosk?.755:2.582;
       float deep=min(recess,min(stopAt.x,stopAt.y));
       vec2 q=start+ray*deep;
       vec2 bit=vec2(.5+.5*q.x/w,q.y/3.699);
       float side=1.-smoothstep(recess-.096,recess,deep);
       float up=step(stopAt.y,stopAt.x)*side;
       float breadth=1.-deep/recess;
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
       if(kiosk&&streetReady>0.&&length(point-cameraPosition)<30.)sky=streetView(point,r,1.04);
       outgoingLight=mix(display*(1.+.55*uNight),sky,fresnel)+vec3(.013,.017,.019)+sun*vec3(1.,.68,.37);
     }
     if(point.x< -24.&&point.x> -52.&&point.z< -171.&&point.z> -199.&&point.y<16.93&&tint.w!=1.){
       vec2 a=point.xz+vec2(33.56,188.19);
       vec2 p=vec2(-a.x-a.y,a.x-a.y)*.707107;
       float y=point.y-10.5;
       // Two vertical sconces and three rows of lamps inside the concourse.
       vec2 close=vec2(abs(p.x)-5.89,p.y-.361);
       float glow=exp(-.72*dot(close,close)-.417*pow(max(abs(y-3.32)-.53,0.),2.));
       float aisle=smoothstep(-.7,1.47,-p.y)*(1.-smoothstep(4.96,5.41,abs(p.x)));
       vec2 bulb=vec2(mod(p.x+1.705,3.41)-1.705,mod(p.y+2.4215,2.283)-1.1415);
       float cone=exp(-dot(bulb,bulb)*.79);
       float bounce=.33+.46*cone+.59*max(0.,dot(n,normalize(vec3(bulb.x-bulb.y,5.1-y,bulb.x+bulb.y))));
       outgoingLight+=(tint.rgb+.073)*vec3(1.,.593,.265)*(glow*1.89+aisle*bounce*.41)*(1.+.55*uNight);
       if(y<1.491&&y>1.38&&p.y<0.){
         vec2 foot=abs(vec2(mod(p.x+.4685,.937)-.4685,p.y+1.92));
         float occlusion=length(max(foot-vec2(.116,.609),0.));
         outgoingLight*=.32+.68*smoothstep(0.,.39,occlusion);
       }
     }
     // Southgate. The gallery spotlights repeat over each framed bay.
     // Broaden the cones towards the floor and let the light run over the sill.
     if(point.z>36.5&&point.z<46.3&&point.x> -131.&&point.x< -99.&&point.y<6.5){
       float x=mod(point.x+138.+1.433,2.866)-1.433;
       float fall=max(0.,5.96-point.y);
       float width=.27+.49*fall;
       vec2 uv=vec2(x,(point.z-43.02)-.57*fall);
       float spot=exp(-dot(uv,uv)/(width*width));
       float room=smoothstep(42.1,43.22,point.z);
       float pool=smoothstep(36.5,42.8,point.z)*(.72+.28*cos(x*2.192))*(1.-smoothstep(5.9,6.43,point.y));
       float side=smoothstep(-131.,-129.,point.x)*(1.-smoothstep(-101.,-99.,point.x));
       // The grate stores its local position in tint.xy, not albedo.
       vec3 bounce=tint.w==46.?outgoingLight*.81:tint.rgb;
       outgoingLight+=vec3(1.,.548,.212)*side*(.064+bounce)*(.69*pool+room*(.31+2.12*spot))*(1.+.55*uNight);
       if(point.y<2.81){
         float pier=length(vec2(mod(point.x+112.206+4.299,8.598)-4.299,point.z-40.885))-.284;
         float tree=min(length(point.xz-vec2(-115.9,38.85))-.829,length(point.xz-vec2(-106.43,41.65))-.545);
         float base=min(min(tree,pier),abs(point.z-42.58));
         float shadow=1.-smoothstep(-.06,.42,base);
         outgoingLight*=1.-.59*shadow*(1.-smoothstep(2.57,2.81,point.y));
       }
     }
     if(point.x>17.2&&point.x<167.&&abs(point.z+794.047)<5.33&&point.y<16.8&&tint.w<4.5){
       float corner=abs(point.z+794.047);
       float bulbs=abs(fract((point.x-31.47)/15.711+.5)-.5)*15.711;
       float lit=1.-smoothstep(.124,4.115,bulbs);
       float leak=(1.-smoothstep(.377,3.627,4.792-corner))*(1.-smoothstep(1.15,5.132,point.y-10.5));
       float weave=.742+.258*cos(point.x*.697);
       outgoingLight+=vec3(.553,.207,.045)*(leak*weave+.271*lit)*(.168+tint.rgb)*.778*(1.+.55*uNight);
     }
     if((tint.w<4.5||tint.w>38.5)&&point.z< -65.&&point.z> -165.&&point.x< -10.&&point.x> -14.69&&point.y>10.38&&point.y<15.385){
       float window=1.-smoothstep(.91,2.64,abs(mod(point.z+70.557,5.34)-2.67));
       float spill=1.-smoothstep(.24,3.33,point.x+14.39);
       outgoingLight+=tint.rgb*vec3(1.,.575,.241)*spill*(.146+.695*window)*(1.+.55*uNight);
       if(point.x< -14.03&&tint.w!=1.&&length(point-cameraPosition)<28.){
         // A dark edge under the counter and a polished band on the glazed tiles.
         float h=point.y-10.5;
         if(h<.839&&h>.219&&n.x>.85&&point.x> -14.207&&point.x< -14.161){
           vec2 tile=point.zy*vec2(6.25,8.);
           vec2 edgeLine=(.5-abs(fract(tile)-.5))/max(fwidth(tile),.012);
           float rim=min(edgeLine.x,edgeLine.y);
           vec3 wall=streetView(point,r,1.25);
           outgoingLight+=wall*(.13+.47*edge)*smoothstep(.26,1.74,rim);
           outgoingLight*=mix(.56,.76+.19*grain,smoothstep(.23,.8,rim))*(1.-.49*smoothstep(.704,.85,h));
         }else if(h>=.91&&h<1.004){
           vec3 quartz=texture2D(tileMap,(n.y>.0?point.xz:point.zy)*.632).rgb;
           outgoingLight*=.624+.68*quartz.r;
           float bay=floor((-point.z-65.217)/5.34);
           float u=point.z+67.887+5.34*bay;
           float transverse=abs(u);
           float contact=abs(point.x+14.373);
           float shade=0.;
           if(bay==7.)shade=length(vec2(mod(u+.211,.422)-.211,contact))+.65*max(0.,transverse-1.356);
           else if(bay==1.)shade=min(length(vec2(max(abs(u-.39)-.37,0.),contact)),min(length(vec2(max(abs(u+1.09)-.134,0.),contact)),length(vec2(max(abs(u+.6)-.16,0.),abs(point.x+14.303)))+.066));
           else if(mod(bay,3.)==1.)shade=length(vec2(max(transverse-1.516,0.),contact*.7));
           else shade=length(vec2(max(abs((mod(bay,2.)==1.?-u:u)-.88)-.426,0.),contact))+.084;
           outgoingLight*=mix(.409,1.,smoothstep(.087,.202,shade));
         }else if(h>1.004&&h<2.03){
           float spec=pow(max(0.,dot(r,vec3(.28,.949,.14))),26.);
           outgoingLight*=.59+.41*max(.0,dot(n,normalize(vec3(.623,.756,.242))));
           outgoingLight+=mix(tint.rgb,vec3(.771,.585,.34),.452)*(.061+.24*spec);
         }
       }
     }
     outgoingLight=mist(outgoingLight,point-cameraPosition);
     #include <opaque_fragment>
     gl_FragColor.a+=puddle;`)
 };
 return mat
}
