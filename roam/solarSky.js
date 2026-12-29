import {ringIce} from './ringIce.js';
import {deepSpaceEvents} from './spaceComet.js';
import {planetLight} from './planetLight.js';
import earthMap from './surfaces/earth.webp';
import sheet from './surfaces/sol.webp';
import {neighbours} from './ephemeris.js';
import {streetPlate} from './streetPlate.js';

// The depth of the far planets would eat the depth precision at the wing.
// Intersect rays with the flight spheres in eye-relative space instead.
// The Moon shares the lunar albedo already bound for Alba.
export function solarSky(T,scene,area){
 const ready={value:0},atlas=new T.Texture();
 atlas.minFilter=T.LinearFilter;atlas.generateMipmaps=false;
 if(sheet)streetPlate(T,sheet,atlas,()=>{ready.value=1});
 const weather=new T.Texture(),detail={value:0};
 weather.generateMipmaps=false;weather.minFilter=T.LinearFilter;weather.wrapS=T.RepeatWrapping;
 let requested=false,loaded=false,fade;
 function refine(){
   if(requested||!earthMap)return;
   requested=true;
   streetPlate(T,earthMap,weather,()=>{loaded=true})
 }
 const positions=neighbours.map(b=>new T.Vector4(b.x,b.y,b.z,b.r));
 const spin=neighbours.map(b=>new T.Vector2(Math.sin(b.tilt*Math.PI/180),Math.cos(b.tilt*Math.PI/180)));
 const origin=new T.Vector3(),axes=new T.Matrix3();
 const uniforms={ready,weather:{value:weather},detail,altimeter:area.sky.material.uniforms.relief,atlas:{value:atlas},moon:area.sky.material.uniforms.albedo||{value:null},
   bodies:{value:positions},tilts:{value:spin},clock:{value:0},exclude:{value:-1},grounded:{value:0},
   skyTint:{value:new T.Color()},haze:{value:0},veil:{value:1},
   origin:{value:origin},axes:{value:axes},speed:{value:0},axis:{value:new T.Vector3()}};
 const ice=ringIce(T,scene,positions[4],spin[4],uniforms.clock);
 const events=deepSpaceEvents(T,scene);
 const sky=new T.Mesh(area.sky.geometry,new T.ShaderMaterial({
   uniforms,depthWrite:false,side:T.BackSide,
   vertexShader:`
     varying vec3 ray;
     uniform mat3 axes;
     void main(){
       ray=axes*position;
       gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
     }`,
   fragmentShader:`
     varying vec3 ray;
     uniform float ready,clock,grounded,speed;
     uniform int exclude;
     uniform vec4 bodies[10];
     uniform vec2 tilts[10];
     uniform vec3 origin,axis,skyTint;
     uniform mat3 axes;
     uniform float haze,veil;
     uniform sampler2D atlas,moon,altimeter,weather;
     uniform float detail;
     const float pi=3.14159265359;
     float hash(vec2 p){
       vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
       p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);
     }
     float noise(vec2 p){
       vec2 b=floor(p),f=fract(p);f=f*f*(3.-2.*f);
       return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
     }
     vec2 polar(vec3 dir){
       return vec2(.5+atan(dir.z,dir.x)/(2.*pi),.5-asin(clamp(dir.y,-1.,1.))/pi);
     }
     vec3 plate(vec2 uv,vec2 base,vec2 size){
       vec2 p=base+.5+vec2(fract(uv.x),clamp(uv.y,0.,1.))*(size-1.);
       return texture2D(atlas,vec2(p.x/2048.,1.-p.y/1536.)).rgb;
     }
     vec3 largeMap(vec2 uv,float x,float y){return plate(uv,vec2(x,y),vec2(1024.,512.));}
     vec3 smallMap(vec2 uv,float x,float y){return plate(uv,vec2(x,y),vec2(512.,256.));}
     ${planetLight}
     vec3 field(vec3 d){
       vec2 p=polar(d)*vec2(1060.,530.);
       vec2 id=floor(p);
       vec2 q=fract(p)-.5;
       float k=hash(id);
       float light=smoothstep(.969,1.,k);
       vec2 eye=vec2(max(.04,length(d.xz)),1.);
       float sparkle=exp(-129.*dot(q*eye,q*eye))*eye.x;
       vec3 haze=plate(p/vec2(1060.,530.),vec2(1024.,1280.),vec2(1024.,256.));
       vec3 stars=sparkle*light*mix(vec3(.62,.73,1.3),vec3(1.72,1.47,.97),hash(id+19.));
       if(speed>.02&&grounded<.5){
         // Subtle peripheral star-parallax stretch during interplanetary cruise.
         float forwardDot=dot(d,axis);
         float side=length(cross(d,axis));
         vec3 streakDir=normalize(d-axis*(.032*speed*side));
         vec2 ps=polar(streakDir)*vec2(1060.,530.);
         vec2 ids=floor(ps),qs=fract(ps)-.5;
         float ks=hash(ids);
         float streaker=smoothstep(.962,1.,ks)*exp(-72.*dot(qs*eye,qs*eye))*eye.x;
         stars+=streaker*speed*smoothstep(.15,.85,side)*(.35+.65*max(0.,forwardDot))*vec3(.84,.93,1.25)*.85;
       }
       return vec3(.007,.011,.027)+ready*haze*vec3(.81,.88,1.)+stars;
     }
     vec3 hot(vec3 n,float view){
       vec2 uv=polar(n);
       float flame=smallMap(uv,512.,1280.).g;
       vec2 p=uv*vec2(412.,206.);
       float cell=noise(p+vec2(clock*.63,0.))+noise(2.4*p-clock*.42)*.38;
       float h=ready*flame+.42*cell;
       return mix(vec3(1.06,.24,.023),vec3(1.99,1.32,.72),h*h)*(.71+.38*sqrt(max(.0,view)));
     }
     // Clouds shear at different rates across adjacent latitudes. Repeat in
     // longitude, using the same spin axis at the limb as below the pilot.
     float airMass(vec2 p){
       float a=noise(p);
       p=mat2(1.61,-1.36,1.36,1.61)*p;
       float b=noise(p+a*.64);
       return a*.57+b*.28+noise(mat2(1.86,1.43,-1.43,1.86)*p+b)*.15;
     }
     vec3 clouds(int i,vec2 uv,vec3 base,vec3 globe,float dist){
       float near=1.-smoothstep(1.19,1.86,dist);
       float t=clock*.062;
       float latitude=asin(clamp(globe.y,-1.,1.));
       // The steepest view below the wing can resolve small folds. Stop
       // drawing those at the horizon, where they crawl at flight speed.
       float px=max(length(fwidth(globe)),.00001);
       float sharp=1.-smoothstep(.00019,.00143,px);
       float a=atan(globe.z,globe.x);
       float cloud=0.,shadow=0.;
       if(i==3){
         // Storm circulation in an elliptical frame centred on the albedo.
         vec2 v=vec2(fract(uv.x-.365+.5)-.5,uv.y-.614)*vec2(4.85,3.47);
         float d=length(v);
         float twist=(.73+sin(t*.63)*.14)*exp(-d*d*21.);
         float c=cos(twist),s=sin(twist);
         vec2 local=mat2(c,-s,s,c)*v;
         float r=length(local)*46.;
         vec2 sweep=local*34.+vec2(t*.16,-t*.14);
         float arm=airMass(sweep+noise(local*79.));
         float eddy=sin(r*3.-arm*7.+t*.87)*.5+.5;
         float storm=1.-smoothstep(.081,.138,d+arm*.017);
         float rim=1.-smoothstep(.004,.026,abs(d-.117+.019*arm));
         float eye=1.-smoothstep(.006,.044,d+.018*arm);
         vec2 cell=vec2(globe.x*8.-globe.z*11.+t*.23,latitude*55.);
         float belt=airMass(cell+vec2(sin(latitude*92.)*.81,0.));
         float streak=sin(latitude*338.+belt*7.);
         vec3 colour=pow(clamp(base,vec3(.0),vec3(1.)),vec3(1.48,1.64,1.83))*.872;
         colour*=.81+.37*belt+.092*streak;
         vec3 umber=mix(vec3(.45,.105,.05),vec3(1.02,.597,.287),arm*.91+eddy*.28);
         colour=mix(colour,umber,storm*.97);
         colour=mix(colour,vec3(.974,.835,.703),.58*rim+.23*eye);
         float detail=airMass(local*269.+vec2(arm*13.+t*.21,eddy*.53));
         cloud=sharp*(.62*detail+.28*arm+.1*eddy);
         shadow=.39*sharp;
         base=colour;
       }else if(i==4){
         float bands=airMass(vec2(globe.x*12.+globe.z*6.-t*.12,latitude*103.));
         float silk=noise(vec2(globe.x*92.,latitude*422.+bands*3.));
         base=base*vec3(.821,.754,.693)*(.74+.42*bands+.13*silk);
         cloud=sharp*silk*.23;
         shadow=.12*sharp;
       }else if(i==5){
         float belt=airMass(vec2(globe.x*9.+globe.z*13.+t*.2,latitude*95.));
         float twist=sin(latitude*89.+belt*6.6);
         float polar=smoothstep(.72,.985,abs(globe.y));
         base=mix(base*vec3(.38,.773,.848),vec3(.014,.064,.132),min(.985,polar*1.29))*(.73+.37*belt+.084*twist);
         cloud=sharp*airMass(globe.xz*212.+vec2(t*.27,belt*2.))*.41;
         shadow=.18*sharp;
       }else{
         // Fine white cirrus torn out of a fast cobalt jet. The upper
         // haze moves faster than the bands below.
         float n=airMass(vec2(globe.z*2.46+globe.x*8.7+t*.7,latitude*52.));
         float wind=latitude*73.+n*7.+sin(7.*a);
         float billow=airMass(globe.xz*72.+vec2(t*.4,latitude*111.));
         vec2 tear=vec2((125.*globe.x+281.*globe.z)+t*3.,latitude*336.+6.*n+billow*3.);
         float veil=airMass(tear);
         float gale=1.-smoothstep(.031,.146,abs(latitude+.31+n*.026));
         float stream=sin(wind+veil*3.);
         float wake=(.29+.71*gale)*smoothstep(.49,.87,n*.34+veil*.64+.064*stream+.061*billow);
         base=mix(vec3(.035,.084,.266),base*vec3(.55,.77,1.02),.32+n*.54+.09*stream);
         base+=vec3(.13,.17,.27)*n;
         base=mix(base,vec3(.808,.948,1.),wake*.94);
         cloud=sharp*airMass(tear*4.6+veil*7.)*.44;
         shadow=.19*sharp;
       }
       return base*(1.+near*(cloud-shadow))+vec3(.28,.296,.315)*near*max(0.,cloud-shadow);
     }
     // The magnetic sheets stand along the spin axis. Intersect each
     // cylindrical curtain twice so the pilot can fly between the folds.
     vec3 curtains(vec3 eye,vec3 dir,float depth){
       vec3 o=(eye-bodies[5].xyz)/bodies[5].w;
       if(dot(o,o)>5.29)return vec3(0.);
       vec2 a=tilts[5];
       vec2 start=vec2(a.y*o.x-a.x*o.y,o.z);
       vec2 slope=vec2(a.y*dir.x-a.x*dir.y,dir.z);
       float d=dot(slope,slope);
       if(d<.000001)return vec3(0.);
       float along=-dot(start,slope)/d;
       float m=dot(start,start)-d*along*along;
       vec3 color=vec3(0.);
       for(int k=0;k<3;k++){
         float r=k==0?.392:k==1?.465:.587;
         if(m>=r*r)continue;
         float span=sqrt((r*r-m)/d);
         for(int j=0;j<2;j++){
           float s=along+(j==0?-span:span);
           if(s<=0.||s*bodies[5].w>depth)continue;
           vec3 point=o+dir*s;
           float h=length(point)-1.;
           if(h<.0||h>.174)continue;
           vec2 w=start+s*slope;
           float t=clock*.21+float(k)*7.;
           float u=atan(w.y,w.x);
           float bend=u*23.+t*.86;
           float ripple=sin(bend*.61)+sin(bend*1.66-t)*.38+.18*sin(bend*3.7);
           float a=u+.01*noise(vec2(u*20.+t*.2,t*.08))+.03*h;
           float lobe=.44+.56*noise(vec2(a*4.+t*.12,12.));
           float low=.016+ripple*.011+.005*sin(71.*a+t)+.002*sin(190.*a)+float(k)*.008;
           float z=h-low;
           float height=.076*(.28+lobe+.27*sin(4.*u+t));
           float curtain=smoothstep(-.004,.006,z)*(1.-smoothstep(.0,height,z));
           float rays=noise(vec2(a*512.+t*.69,t*.3))*.6+noise(vec2(a*193.+t*.28,3.))*.4;
           float glow=exp(-abs(z+.001)*93.);
           float folds=.25+.75*pow(.5+.5*cos(59.*a+ripple*3.4+t),2.);
           vec3 hue=mix(vec3(.058,1.,.565),vec3(.341,.208,1.11),smoothstep(.0,.065,z));
           float light=(curtain*(.24+1.19*rays*rays)*folds+glow*.23)*lobe;
           color+=hue*light*smoothstep(0.,.029,s)*smoothstep(.0,.06,span);
         }
       }
       return color;
     }
     vec3 rock(int i,vec3 n,vec3 eye,vec3 sun,float d){
       vec2 a=tilts[i];vec3 globe=vec3(a.y*n.x-a.x*n.y,a.x*n.x+a.y*n.y,n.z);
       vec2 uv=polar(globe);float row=uv.y;
       uv.x+=i==0?.066+.00047*clock:i==2?.383:i==3?.512:.143;
       float light=dot(n,sun);
       float view=max(0.,dot(n,eye)),edge=pow(1.-view,3.);
       if(i==9)return hot(n,view);
       vec3 base,air=vec3(.09,.145,.23),lit=vec3(0.);
       if(i==0){
         if(ready>.5)return home(uv,n,eye,sun,d);
         air=vec3(.162,.537,1.12);
       }else if(i==1||i==7){
         if(ready>.5||i==1)return vacuum(uv,n,eye,sun,d,i==1);
         air=vec3(.0);
       }else if(i==2){base=largeMap(uv,1024.,512.);air=vec3(.97,.35,.12);}
       else if(i==3){
         uv.x+=sin(uv.y*98.+clock*.051)*.0015;
         base=largeMap(uv,0.,512.);air=vec3(.88,.63,.44);
       }else if(i==4){
         base=smallMap(uv,1024.,1024.);
         vec3 axis=vec3(a.x,a.y,0.);
         float u=-globe.y/(dot(sun,axis)+.0001);
         float radial=length(n+sun*u);
         if(u>0.&&radial>1.22&&radial<2.29)base*=.53+.27*(1.-smoothstep(.0,.035,abs(radial-1.95)));
         air=vec3(1.,.77,.53);
       }else if(i==5){base=smallMap(uv,1536.,1024.);air=vec3(.15,.83,1.);}
       else if(i==6){base=smallMap(uv,0.,1280.);air=vec3(.18,.41,1.);}
       else{base=smallMap(uv,512.,1024.);air=vec3(1.,.64,.28);}
       float grain=noise(uv*vec2(2135.,1067.))-.5;
       if(ready<.5)base=mix(vec3(.18,.26,.38),air*.7+.24,.59+.19*sin(row*36.));
       bool gas=i>=3&&i<=6;
       if(gas&&ready>.5)base=clouds(i,uv,base,globe,d);
       float noon=sqrt(max(0.,light));
       float near=1.-smoothstep(1.3,3.9,d);
       base*=1.+near*grain*(i==1||i==2||i==7?.145:.032);
       float dusk=smoothstep(-.25,.12,light);
       vec3 color=base*(vec3(.095,.126,.208)+noon*vec3(1.06,.99,.92));
       color+=air*(gas?.22*edge+.04*near:.54*edge+.114*near)*dusk;
       return color+lit*ready;
     }
     void main(){
       vec3 dir=normalize(ray),eye=grounded>.5?origin:cameraPosition;
       vec3 col=field(dir);
       float dist=1.e7,limb=10.,air=0.;int hit=-1;
       vec3 halo=vec3(0.),toSun=-eye;
       vec3 sun=normalize(toSun);
       float sunRange=max(1.,length(toSun)/bodies[9].w);
       float theta=length(cross(dir,sun))*sunRange;
       if(dot(dir,sun)>0.){
         float along=atan(dir.y-sun.y,dir.x-sun.x);
         float wisps=.68+.43*noise(vec2(along*23.,clock*.18))+.23*noise(vec2(along*89.,clock*.55));
         float x=max(0.,theta-.986);
         col+=smoothstep(0.,.59,dot(dir,sun))*vec3(1.32,.73,.28)*(.071/(.14+x)+.013/(.009+x)+.16*exp(-x*2.4)*wisps);
       }
       for(int i=0;i<10;i++){
         if(i==exclude)continue;
         vec3 v=bodies[i].xyz-eye;float r=bodies[i].w;
         float t=dot(v,dir);if(t<=0.)continue;
         vec3 off=v-dir*t;float q=dot(off,off);
         if(q>r*r*1.127)continue;
         float l=sqrt(q)/r;
         if(i!=1&&i!=7&&i!=9&&l<1.08&&t<dist){
           float sunward=clamp(.48-.64*dot(off/r,sun),0.,1.);
           float limbNear=1.-smoothstep(1.35,4.2,length(v)/r);
           vec3 hue=i==0?vec3(.16,.58,1.34)
             :i==2?vec3(.95,.32,.09)
             :i==3?vec3(.92,.66,.41)
             :i==4?vec3(1.,.81,.52)
             :i==5?vec3(.22,.88,1.06)
             :i==6?vec3(.2,.52,1.3)
             :vec3(1.12,.78,.28);
           float soft=i==8?38.:i==0?54.:62.;
           float tight=i==8?132.:189.;
           vec3 sunsetRim=i==0?vec3(1.,.42,.12)*exp(-abs(dot(off/r,sun))*9.)*.38:vec3(0.);
           halo=(hue*sunward+sunsetRim)*(1.+.34*limbNear)*(.64*exp(-abs(1.-l)*tight)+.24*exp(-abs(1.-l)*soft));
           air=t;
         }
         if(l>1.)continue;
         t-=sqrt(max(0.,r*r-q));
         if(t>0.&&t<dist){dist=t;hit=i;limb=length(v)/r;}
       }
       if(hit>=0){
         vec3 n=normalize((eye-bodies[hit].xyz)+dir*dist);
         col=rock(hit,n,-dir,hit==9?sun:normalize(-bodies[hit].xyz),limb);
       }
       if(air<dist*1.11)col+=halo;
       // A real, tilted annulus. The far side can pass behind Saturn and
       // the rings cast a band on the planet itself.
       vec3 pole=vec3(tilts[4],0.);
       vec3 ring=(eye-bodies[4].xyz)/bodies[4].w;
       float incidence=dot(dir,pole);
       if(abs(incidence)>.00001){
         float t=-dot(ring,pole)/incidence;
         if(t>0.&&t*bodies[4].w<dist){
           vec3 at=ring+t*dir;float r=length(at);
           if(r>1.22&&r<2.29){
             float fade=smoothstep(1.22,1.46,r)*(1.-smoothstep(2.22,2.29,r));
             float gap=smoothstep(.017,.027,abs(r-1.95))*smoothstep(.005,.009,abs(r-2.19));
             float grain=noise(vec2(r*280.,1.))*.3+noise(vec2(r*32.,1.))*.33+.49;
             float light=dot(sun,at)<0.?smoothstep(.93,1.06,length(cross(sun,at))):1.;
             float dust=1.-smoothstep(.023,.116,t);
             grain*=1.+dust*(noise(at.xz*4600.)-.5)*.63;
             col=mix(col,mix(vec3(.131,.127,.144),vec3(.872,.738,.553),light)*grain,
               fade*gap*(r>1.94?.6:.87)*(.294+.706*smoothstep(.018,.061,t)));
           }
         }
       }
       col+=curtains(eye,dir,dist);
       if(haze>.01&&veil>.001){
         float h=clamp(dot(dir,axes[1]),0.,1.);
         float glow=max(0.,dot(dir,sun));
         // Match the haze at the horizon to the fog on the terrain.
         // Sample a wind-sheared layer in the tangent plane of the site.
         vec2 high=vec2(dot(dir,axes[0]),dot(dir,axes[2]))/(h+.097);
         high.x+=clock*.008;
         vec2 jet=high*vec2(.83,4.2)+airMass(high*1.4)*.87;
         float cloud=airMass(jet)+.19*airMass(jet*6.+clock*.013)-.59;
         float depth=smoothstep(.018,.465,h);
         vec3 dusk;
         if(haze<.8){
           dusk=mix(skyTint,vec3(.644,.364,.272),.81*sqrt(h));
           dusk+=.44*cloud*vec3(1.,.86,.8)*smoothstep(-.21,.1,cloud);
           dusk+=pow(glow,19.)*vec3(.075,.32,.52);
           dusk=mix(dusk,col,.23*pow(glow,47.));
         }else{
           dusk=mix(skyTint,vec3(.45,.224,.118),sqrt(h));
           dusk+=.51*cloud+pow(glow,5.)*vec3(.47,.35,.13);
         }
         col=mix(col,mix(skyTint,dusk,depth),veil);
       }
       if(speed>.01)col+=vec3(.083,.112,.19)*smoothstep(.34,1.,dot(axis,dir))*speed;
       gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
       #include <colorspace_fragment>
     }`
 }));
 sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
 return {sky,uniforms,refine,tick(t,dir,speed,position){
   ice.tick(position,uniforms.grounded.value,speed);
   events.update(t,position,uniforms.grounded.value>.5);
   if(loaded&&detail.value<1){
     fade??=t;
     detail.value=Math.min(1,Math.max(0,t-fade)*1.85)
   }
   uniforms.clock.value=t;uniforms.axis.value.copy(dir);uniforms.speed.value=speed
 },dispose(){
   events.dispose();ice.dispose();sky.removeFromParent();sky.material.dispose();atlas.dispose();weather.dispose()
 }}
}
