// The colour and elevation maps are part of NASA SVS's CGI Moon Kit.
import {streetPlate} from './streetPlate.js';
import colour from './lroc_color_2k.jpg';
import distant from './surfaces/lroc_1k.jpg';
import heights from './ldem_3_8bit.jpg';

// The pilot and the pixel shader share the same bodies, in scene units.
export const bodies=[
 {name:'Alba',key:'alba',x:-1180,y:1130,z:-5320,r:688},
 {name:'Vesper',key:'vesper',x:239,y:1735,z:-6440,r:408},
 {name:'Arrakis',key:'dunes',x:0,y:-1170,z:0,r:1170}
];
// The shuttle, orbital course and patrol must use the same centre and radius.
export const stationSite={name:'Death Star',key:'station',x:268,y:305,z:-1040,r:111,airspace:195};
// The surface is a local tangent plane. The flight rig carries its bearing
// into the orbital frame with altitude. All receivers read the same axis.
export const surfaceSun=[-38,12,-65],orbitalSun=[.36,.86,.39];
export const airColumn=`
 float airColumn(float elevation,float twilight,float space){
   float dust=exp(-max(0.,elevation)*4.85);
   return (1.-space)*(1.-.66*twilight)*(.29+.70*dust);
 }
`;
// Alba's prime meridian is rotated relative to Sirocco's. Keep the map, the
// address on the envelope and the local horizon tied to that same longitude.
const meridian=-48.8;
export const orbitalLimb=`
 vec3 orbitalLimb(vec3 d,vec3 c,float drift){
  // A grazing view through the upper atmosphere from the shuttle.
  float h=d.y+.289-.198*d.x+.284*d.x*d.x;
  if(h<0.){
    vec2 p=vec2(d.x*.42+drift,sqrt(-h)*1.23);
    float vapour=n(p)+.57*n(p*2.6)+.33*n(p*6.8)+.13*n(p*18.);
    float bank=smoothstep(-.18,.34,vapour);
    c=mix(vec3(.045,.125,.28),vec3(.45,.61,.79),bank)*(.75+.27*d.x);
  }
  c+=vec3(.106,.388,.97)*exp(-abs(h)*(h>0.?89.:21.));
  c+=vec3(.65,.86,1.)*exp(-abs(h)*357.);
  return c;
 }`;

export function landingFrame(T){
 const [alba,,home]=bodies;
 const lat=-(8+19/60)*Math.PI/180,lon=(31.2-meridian)*Math.PI/180;
 const up=new T.Vector3(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat));
 const origin=new T.Vector3().copy(alba).addScaledVector(up,alba.r);
 // Face the delivery with home just to one side, and Vesper behind the pad.
 const z=new T.Vector3().copy(home).sub(origin).projectOnPlane(up).normalize().applyAxisAngle(up,.055);
 const x=new T.Vector3().crossVectors(up,z);
 const axes=new T.Matrix3().set(x.x,up.x,z.x,x.y,up.y,z.y,x.z,up.z,z.z);
 const sun=new T.Vector3(...orbitalSun).normalize().applyMatrix3(axes.clone().transpose());
 return {axes,origin,sun}
}
// Painted with directions, not screen positions. The sky follows the lens all the way around.
export function firmament(T,scene,noise,frame,atlas){
 const wind={value:0},space={value:0},twilight={value:0},moodWarm={value:0};
 const compact=!!(scene.userData?.touchAuto||scene.userData?.lowPower);
 // The flight stays parked while the player walks on Alba. Three shares
 // the GPU storage of a cloned texture but tracks each owner's disposal.
 const map=(src,shared,{red=false,noMip=false,cap=0,exact=false}={})=>{
   if(shared?.value.image?.width){
     const m=shared.value.clone();
     m.wrapS=T.RepeatWrapping;
     return {value:m}
   }
   const m=typeof createImageBitmap==='function'?new T.Texture():new T.TextureLoader().load(src);
   m.wrapS=T.RepeatWrapping;
   if(red)m.format=T.RedFormat;
   if(exact)m.userData.exact=true;
   if(noMip){m.generateMipmaps=false;m.minFilter=T.LinearFilter}
   if(typeof createImageBitmap==='function')streetPlate(T,src,m,undefined,undefined,cap);
   return {value:m}
 };
 // From the dunes each moon covers less than a sixth of the sky.
 // Request the full atlas at launch. Both sky layers share this uniform.
 const small=typeof colour==='string'&&!colour.startsWith('data:');
 const albedo=map(small?distant:colour,atlas?.albedo,{noMip:compact,cap:compact?1024*512:0});
 let detail=!small,retired=false,pendingFull=null;
 const retire=()=>{retired=true;if(pendingFull){pendingFull.dispose();pendingFull=null}};
 albedo.value.addEventListener('dispose',retire);
 function loadLunarAtlas(){
   if(detail||retired)return;
   detail=true;
   const full=new T.Texture();
   full.wrapS=T.RepeatWrapping;
   if(compact){full.generateMipmaps=false;full.minFilter=T.LinearFilter}
   pendingFull=full;
   streetPlate(T,colour,full,()=>{
     if(pendingFull===full)pendingFull=null;
     if(retired||!(full.image?.width>=512)){
       full.dispose();detail=false;return
     }
     const old=albedo.value;albedo.value=full;
     old.removeEventListener('dispose',retire);old.dispose()
   },undefined,compact?1024*512:0)
 }
 const [a,b,home]=bodies.map(p=>({value:new T.Vector4(p.x,p.y,p.z,p.r)}));

 if(frame)a.value.w=0;
 const material = new T.ShaderMaterial({
   // The background replaces every pixel. Disabling blending also lets it
   // share one linked program with the translucent layer during takeoff.
   depthWrite:false,side:T.BackSide,blending:T.NoBlending,uniforms:{
     skyAxes:{value:frame?.axes||new T.Matrix3()},skyOrigin:{value:frame?.origin||new T.Vector3()},
     starSize:{value:.027},lightAxis:{value:new T.Vector3(...(frame?orbitalSun:surfaceSun)).normalize()},station:{value:new T.Vector4(stationSite.x,stationSite.y,stationSite.z,stationSite.r)},
     aMoon:a,bMoon:b,home,shuttle:{value:0},space,wind,twilight,moodWarm,ascent:{value:0},aerial:{value:1},foreground:{value:false},
     uNoise:{value:noise},albedo,relief:map(heights,atlas?.relief,{red:true,noMip:true,exact:true})},
   vertexShader:`
   uniform mat3 skyAxes;
   uniform vec3 skyOrigin;
   uniform bool foreground;
   varying vec3 ray,observer;
   void main(){
     ray=skyAxes*position;observer=skyOrigin+skyAxes*cameraPosition;
     if(foreground)gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position*25.,1.);
     else gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;
   }`,
   fragmentShader:`
   uniform bool foreground;
   uniform float wind,space,shuttle,twilight,moodWarm,ascent,aerial;uniform sampler2D uNoise,albedo,relief;
   uniform vec4 aMoon,bMoon,home,station;
   uniform float starSize;
   uniform vec3 lightAxis;
   ${airColumn}
   varying vec3 ray,observer;
   float n(vec2 p){return texture2D(uNoise,p).r-.5;}
   ${orbitalLimb}
   float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
   const vec2 dx=vec2(.00097656,0.),dy=vec2(0.,.00195312);
   float randomCell(vec2 p){
     vec3 q=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.1030,.0973));
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
   }
   float star(vec2 p,float rarity){
     vec2 id=floor(p),v=fract(p)-.5;
     float f=randomCell(id);
     v-=.68*(vec2(randomCell(id.yx+4.41),randomCell(id+5.))-.5);
     return smoothstep(rarity,1.,f)*exp(-dot(v,v)*66.);
   }
   vec2 lonLat(vec3 s){
     return vec2(atan(s.x,s.z)*.159155+.5,asin(clamp(s.y,-1.,1.))*.31831+.5);
   }
   vec3 cosmos(vec3 d){
     // A cubical projection avoids the starburst at either pole during a roll.
     vec3 axis=abs(d);
     vec2 grid=axis.z>=max(axis.x,axis.y)?d.xy/axis.z:
       axis.y>axis.x?d.zx/axis.y+4.:d.yz/axis.x-4.;
     vec2 p=vec2(d.x+.39*d.z,d.y+.27*d.z)*1.12;
     float dust=n(p*.41)+.57*n(p)+.27*n(p*3.83)+.09*n(p*14.);
     float latitude=dot(d,vec3(-.39,.885,.235))+.27*dust;
     float milky=exp(-abs(latitude)*6.);
     float knots=n(p*1.7)+.48*n(p*5.8)+.31*n(p*22.)+.17*n(p*70.);
     float lane=exp(-abs(latitude+.17*knots)*37.);
     vec3 cloud=mix(vec3(.27,.36,.57),vec3(.77,.46,.32),smoothstep(.08,.39,knots));
     vec3 c=vec3(.021,.028,.062)+milky*max(.0,dust+.30+knots*.39)*cloud*(1.-.74*lane);
     c+=vec3(.039,.049,.102)*exp(-abs(d.y)*2.7);
     float dots=star(grid*71.,.948)+star(grid*31.-.5,.987)*1.24;
     dots+=star(grid*132.,.79)*(.17+.36*milky);
     return c+mix(vec3(.61,.8,1.),vec3(1.,.85,.7),clamp(knots*3.+.5,0.,1.))*dots;
   }
   vec2 impact(vec2 site){
     vec2 id=floor(site);
     float seed=randomCell(id);
     vec2 v=fract(site)-.5+.58*vec2(randomCell(id+5.)-.5,randomCell(id-73.)-.5);
     float size=.035+.164*seed*seed;
     float t=length(v)/size;
     float slope=.17*smoothstep(.0,.71,t)*(1.-smoothstep(.75,1.,t))
                -.13*smoothstep(.91,1.11,t)*(1.-smoothstep(1.11,1.32,t));
     return slope*v/max(.001,length(v))*smoothstep(.14,.59,seed);
   }
   vec3 body(vec3 c,vec3 d,vec4 centre,float kind){
     if(centre.w<=0.)return c;
     vec3 toCentre=centre.xyz-observer;
     float advance=dot(toCentre,d);
     if(advance<=0.)return c;
     // Perpendicular ray distance avoids cancellation near a distant limb.
     vec3 offset=(d*advance-toCentre)/centre.w;
     float r=length(offset);
     bool planet=kind>1.5&&kind<2.5;
     if(r>1.12)return c;
     if(kind==1.){
       // A thin, sunward band above Vesper. Alba has no atmosphere.
       float lit=smoothstep(-.5,.46,dot(offset,lightAxis));
       float haze=max(0.,r-1.);
       c+=lit*(vec3(.09,.36,.64)*exp(-haze*57.)+vec3(.58,.8,1.)*exp(-haze*192.));
     }
     if(planet){
       float lit=smoothstep(-.36,.54,dot(offset,lightAxis));
       float air=max(0.,r-1.);
       c+=mix(vec3(.061,.13,.27),vec3(.91,.43,.17),lit)*exp(-air*65.);
       c+=vec3(.41,.67,1.)*(.33+.67*lit)*exp(-air*178.);
     }
     if(r>1.002)return c;
     float z=sqrt(max(0.,1.-r*r));
     vec3 normal=normalize(offset-z*d);
     float limb=smoothstep(.998,1.002,r);
     // Back of the distant station, roughly 30 pixels across from Alba.
     if(kind>2.5){
       float seam=smoothstep(.01,.07,abs(normal.y));
       float side=max(0.,dot(normal,lightAxis));
       return mix((vec3(.03,.05,.08)+vec3(.47,.53,.59)*side)*(.45+.55*seam),c,limb);
     }
     if(planet){
       vec2 p=vec2(normal.x+.334*normal.z,normal.y-.67*normal.z)*1.49;
       p+=n(p*.6)*.21;
       float k=n(p)+n(p*4.3)*.48+n(p*11.)*.2+.073*n(p*54.);
       float lift=dot(normal,lightAxis);
       vec3 ground=mix(vec3(.44,.209,.123),vec3(.89,.63,.41),smoothstep(-.22,.13,k));
       ground+=.022*sin(k*65.+normal.y*8.)+.066*n(p*58.);
       vec2 flow=p*vec2(.7,2.1)+vec2(.0019*wind,0.);
       flow+=.29*vec2(n(flow),n(flow.yx*1.72));
       float vapour=n(flow)+.48*n(flow*3.)+.3*n(flow*10.)+.15*n(flow*33.);
       float cloud=smoothstep(.09,.39,vapour);
       ground*=1.-.25*smoothstep(.09,.3,vapour+n(flow*14.+.012)*.31);
       ground=mix(ground,vec3(.97,.88,.75),cloud*.91);
       vec3 surface=ground*mix(vec3(.061,.085,.14),vec3(1.15,1.12,1.04),smoothstep(-.19,.86,lift));
       float day=smoothstep(-.27,.63,lift);
       surface+=vec3(.96,.43,.17)*pow(1.-z,2.)*(.15+.72*day);
       surface+=vec3(.24,.48,.71)*pow(1.-z,5.)*(.34+.66*day);
       return mix(surface,c,limb);
     }
     vec2 uv=lonLat(normal)+vec2(mix(${meridian/360},.522,kind),0.);
     vec3 rock=texture2D(albedo,uv).rgb;
     vec2 gradient=vec2(texture2D(relief,uv+dx).r-texture2D(relief,uv-dx).r,
                        texture2D(relief,uv+dy).r-texture2D(relief,uv-dy).r);
     vec3 east=normalize(vec3(normal.z,1.e-6,-normal.x));
     float nearRock=1.-smoothstep(.28,1.29,(length(toCentre)-centre.w)/centre.w);
     if(nearRock>.0){
       vec2 site=uv*vec2(174.,87.);
       // Resolve the broken lips of small impacts as the spacecraft drops
       // below the scale of the elevation map. Fixed in lunar coordinates.
       vec2 rubble=texture2D(uNoise,site*.11).rg-.5;
       site+=rubble*.037;
       gradient+=nearRock*(impact(site)+.65*impact(site*2.3)+.49*impact(site*5.8)+.113*rubble);
     }
     vec3 micro=normalize(normal-(east*gradient.x+cross(normal,east)*gradient.y)*1.96);
     float incidence=dot(normal,lightAxis);
     float illumination=pow(max(.0,dot(micro,lightAxis)),.54)*smoothstep(-.14,.06,incidence);
     float grain=n(uv*53.)+.48*n(uv*147.);
     vec3 tint=mix(vec3(1.,.859,.697),vec3(.81,.872,.963),kind);
     vec3 stone=(rock*1.65+(.059+.111*nearRock)*grain)*tint;
     vec3 lit=stone*(vec3(.096,.146,.232)+.96*illumination);
     lit+=vec3(.18,.16,.15)*pow(1.-z,4.)*(.5+.5*incidence);
     lit=lit/(1.+max(0.,max(lit.r,max(lit.g,lit.b))-.79)*.87);
     // Earthshine lifts the unlit face. The same column of dust that
     // veils the station washes out the lower limb first.
     if(kind==1.){
       // Wind shears the high cloud into narrow bands. Anchor them in
       // moon coordinates so the banks stay in place during the turn.
       vec2 flow=vec2(normal.x+.31*normal.z,normal.y-.18*normal.z)*vec2(2.3,6.7);
       flow.x+=wind*.002;
       flow+=.73*vec2(n(flow*.26),n(flow.yx*.38+.12));
       float bank=n(flow)+.55*n(flow*2.74)+.23*n(flow*7.2)+.13*n(flow*22.);
       float veil=smoothstep(-.07,.24,bank+.115*abs(normal.y));
       float frost=smoothstep(-.29,.42,incidence);
       lit=mix(lit,vec3(.068,.135,.255)+vec3(.93,.845,.777)*frost,.51*veil);
       lit+=vec3(.074,.31,.48)*pow(1.-z,2.8)*(.21+.79*frost);
     }
     float air=airColumn(d.y,twilight,space);
     float day=(1.-space)*(1.-twilight);
     vec3 reflected=stone*mix(vec3(.37,.24,.16),vec3(.15,.21,.32),kind);
     lit+=reflected*day*(1.-illumination);
     vec3 glow=mix(vec3(.97,.66,.42),vec3(.54,.67,.81),kind);
     vec3 sky=mix(c,glow,.24*day);
     // The last sunlit strip is narrower than a pixel at the far limb.
     float edgeSun=smoothstep(.01,.43,dot(normal,lightAxis)+.22);
     lit+=day*edgeSun*pow(1.-z,2.)*vec3(.73,.52,.29);
     lit=mix(lit,vec3(dot(lit,vec3(.3,.55,.15))),kind*day*.44);
     vec3 moon=mix(lit,sky,air)+day*illumination*vec3(.29,.19,.081)*(1.-air);
     return mix(moon,c,limb);
   }
   void main(){
     vec3 d=normalize(ray);
     if(foreground&&d.y>.08)discard;
     vec3 sun=lightAxis;
     float ds=distance(d,sun);
     float day=max(0.,dot(d,sun));
     float a=max(.0,d.y);
     vec3 high=vec3(.149,.21,.249)+vec3(.02,-.01,.05)*max(0.,-moodWarm)-vec3(.04,.02,-.04)*max(0.,moodWarm), glow=vec3(1.,.736,.412);
     vec3 dusk=mix(vec3(.59,.513,.454),vec3(.965,.796,.61),.24+day*.72)+moodWarm*vec3(.18,.045,-.12)*(1.-.6*twilight);
     vec3 c=mix(high,dusk,exp(-a*5.65));
     c+=vec3(.117,.109,.106)*exp(-pow(abs(a-.30)*4.,2.));
     float warmth=exp(-ds*2.7);
     c+=vec3(.235,.136,.05)*warmth;
     vec2 nn=d.xz/max(.035,a);
     float mist=n(nn*vec2(.03,.09))+.43*n(nn*vec2(.064,.13))+.2*n(nn*.32);
     c+=vec3(.20,.135,.133)*(mist+.09)*smoothstep(.01,.18,a)*exp(-a*2.9);
     if(shuttle>.5){
       vec3 stars=cosmos(d);
       c=stars*(.068+.91*smoothstep(.18,.45,stars.g));
       c=orbitalLimb(d,c,0.);
       gl_FragColor=vec4(c,1.);
      gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      #include <colorspace_fragment>

       return;
     }
     if(space>0.||twilight>.0)c=mix(c,cosmos(d),max(space,.87*twilight));

     c+=(1.-space)*(1.-twilight)*(vec3(.68,.437,.20)*exp(-ds*9.)+vec3(.28,.27,.26)*exp(-ds*22.));
     c+=space*vec3(1.,.68,.31)*exp(-ds*46.);
     float radius=mix(.038,starSize,space);
     c=mix(c,max(c,vec3(3.7,2.73,1.79)),(1.-twilight*(1.-space))*(1.-smoothstep(radius-.001,radius+.001,ds)));
     bool nearHome=distance(observer,home.xyz)<distance(observer,aMoon.xyz);
     if(!nearHome&&space>.0)c=body(c,d,home,2.);
     if(aMoon.w==0.)c=body(c,d,station,3.);
     if(distance(observer,aMoon.xyz)<distance(observer,bMoon.xyz)){
       c=body(c,d,bMoon,1.);c=body(c,d,aMoon,0.);
     }else{
       c=body(c,d,aMoon,0.);c=body(c,d,bMoon,1.);
     }
     if(nearHome&&space>.0)c=mix(c,body(c,d,home,2.),smoothstep(.12,.87,space));
     if(space>=1.){
       gl_FragColor=sRGBTransferEOTF(vec4(c+(hash(gl_FragCoord.xy)-.5)*.009,1.));
       #include <colorspace_fragment>
       return;
     }
     vec3 sunlit=c;
     // High ice clouds. The wind shears each successive layer.
     vec2 cloud=d.xz/max(.032,d.y+.065)*vec2(.088,.21);
     cloud.x+=wind*.0017;cloud.y+=.045*n(cloud*.87);
     float whorl=n(cloud)+.52*n(cloud*2.1)+.24*n(cloud*5.2);
     float cirrus=smoothstep(.072,.48,whorl)*smoothstep(.04,.2,d.y)*.77;
     c=mix(c,mix(vec3(.97,.72,.48)+.24*warmth,vec3(.37,.24,.32),twilight),cirrus*(.43+.47*warmth));
     c+=mix(vec3(.18,.12,.085),vec3(.23,.076,.038),twilight)*exp(-abs(d.y-.074)*18.);
     // Layered basalt escarpments beyond the walkable part of the desert.
     float ang=atan(d.z,d.x);
     for(int j=0;j<4;j++){
       float k=float(j);
       vec2 f=vec2(ang*.43,.2+k*.173);
       float ridge=n(f)*.095+n(f*2.1)*.045+n(f*7.56)*.026+n(f*21.6)*.011;
       float h=(.031-.023*k)+ridge*(.96-.096*k)+.017*smoothstep(.14,.183,n(f*1.3));
       vec3 cliff=mix(vec3(.841,.717,.593),vec3(.509,.372,.315),k*.241)+vec3(.208,.148,.091)*exp(-ds*3.3);
       cliff*=mix(vec3(1.),vec3(.3,.31,.58),twilight);
       c=mix(c,cliff,(1.-smoothstep(h-.0036,h+.0039,d.y))*(.29+k*.079));
     }
     c+=vec3(.087,.065,.043)*exp(-abs(d.y)*16.);
     c=mix(c,mix(vec3(.79,.646,.493),vec3(.16,.12,.19),twilight),.77*(1.-smoothstep(-.1,.028,d.y)));
     c=mix(c,sunlit,space);
     if(ascent>0.){
       // The local tangent at the launch pad gradually gives way to the
       // planet's true limb. Dip = acos(radius / distance from the centre).
       vec3 radial=observer-home.xyz;
       float dip=sqrt(max(.0,1.-pow(home.w/(home.w+ascent),2.)));
       float height=mix(d.y+dip,dot(d,normalize(radial))+sqrt(max(.0,1.-home.w*home.w/dot(radial,radial))),smoothstep(76.,169.,ascent));
       float weather=smoothstep(5.,47.,ascent)*(1.-smoothstep(111.,173.,ascent));
       float glint=ds,heat=exp(-glint*3.);
       float line=exp(-abs(height)*14.);
       float billow=n(d.xz*3.+d.y*7.)+.45*n(d.xz*13.)+.21*n(d.xz*54.);
       vec3 deck=mix(vec3(.89,.53,.31),vec3(.16,.144,.245),twilight)+.17*billow;
       c=mix(c,deck,weather*(1.-smoothstep(-.015,.083,height+.032*billow)));
       c+=weather*(vec3(.094,.22,.47)*exp(-abs(height-.078)*8.)+vec3(.42,.16,.055)*line);
       float light=weather*twilight;
       float reveal=smoothstep(.234,.325,dip);
       c+=light*(.15+.85*reveal)*(vec3(.98,.36,.089)*heat*line+vec3(.48,.195,.049)*exp(-glint*6.));
       c+=light*reveal*vec3(.96,.53,.24)*exp(-glint*17.);
       float disc=(1.-smoothstep(.031,.034,glint))*smoothstep(-.006,.005,height);
       c=mix(c,vec3(3.1,1.91,.81),disc*light);
     }
     gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)*.013,aerial);
     if(foreground)gl_FragColor.a*=1.-smoothstep(.025,.08,d.y);
      gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      #include <colorspace_fragment>

   }`
 });
 const sky=new T.Mesh(new T.SphereGeometry(1,32,18),material);
 sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky);return {wind,sky,space,twilight,moodWarm,loadLunarAtlas};
}
