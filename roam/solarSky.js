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
 const positions=neighbours.map(b=>new T.Vector4(b.x,b.y,b.z,b.r));
 const spin=neighbours.map(b=>new T.Vector2(Math.sin(b.tilt*Math.PI/180),Math.cos(b.tilt*Math.PI/180)));
 const origin=new T.Vector3(),axes=new T.Matrix3();
 const uniforms={ready,atlas:{value:atlas},moon:area.sky.material.uniforms.albedo||{value:null},
   bodies:{value:positions},tilts:{value:spin},clock:{value:0},exclude:{value:-1},grounded:{value:0},
   skyTint:{value:new T.Color()},haze:{value:0},
   origin:{value:origin},axes:{value:axes},speed:{value:0},axis:{value:new T.Vector3()}};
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
     uniform float haze;
     uniform sampler2D atlas,moon;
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
     vec3 field(vec3 d){
       vec2 p=polar(d)*vec2(1060.,530.);
       vec2 id=floor(p);
       vec2 q=fract(p)-.5;
       float k=hash(id);
       float light=smoothstep(.969,1.,k);
       vec2 eye=vec2(max(.04,length(d.xz)),1.);
       float sparkle=exp(-129.*dot(q*eye,q*eye))*eye.x;
       vec3 haze=plate(p/vec2(1060.,530.),vec2(1024.,1280.),vec2(1024.,256.));
       return vec3(.007,.011,.027)+ready*haze*vec3(.81,.88,1.)+
         sparkle*light*mix(vec3(.62,.73,1.3),vec3(1.72,1.47,.97),hash(id+19.));
     }
     vec3 hot(vec3 n,float view){
       vec2 uv=polar(n);
       float flame=smallMap(uv,512.,1280.).g;
       vec2 p=uv*vec2(412.,206.);
       float cell=noise(p+vec2(clock*.63,0.))+noise(2.4*p-clock*.42)*.38;
       float h=ready*flame+.42*cell;
       return mix(vec3(1.06,.24,.023),vec3(1.99,1.32,.72),h*h)*(.71+.38*sqrt(max(.0,view)));
     }
     vec3 rock(int i,vec3 n,vec3 eye,vec3 sun,float d){
       vec2 a=tilts[i];vec3 globe=vec3(a.y*n.x-a.x*n.y,a.x*n.x+a.y*n.y,n.z);
       vec2 uv=polar(globe);float row=uv.y;
       uv.x+=i==0?.066+.00047*clock:i==2?.383:.143;
       float light=dot(n,sun);
       float view=max(0.,dot(n,eye)),edge=pow(1.-view,3.);
       if(i==9)return hot(n,view);
       vec3 base,air=vec3(.09,.145,.23),lit=vec3(0.);
       if(i==0){
         // Independently advected cloud cover with a sunward shadow offset.
         base=largeMap(uv,0.,0.);
         vec2 v=uv+vec2(.00031*clock,0.);
         vec3 radar=largeMap(v,1024.,0.);
         float cover=smoothstep(.078,.93,radar.r);
         float shadow=largeMap(v+sun.xz*.0034,1024.,0.).r;
         float ocean=smoothstep(.022,.16,base.b-base.r);
         float water=pow(max(0.,dot(reflect(-sun,n),eye)),92.)*ocean;
         base=mix(base,vec3(.117,.21,.264),ocean*.35);
         base*=mix(.95,.77,ocean)*(1.-.31*shadow);
         base=mix(base+water*vec3(.93,.83,.65),vec3(1.,1.,1.04),cover*.89);
         float lights=largeMap(uv,1024.,0.).g;
         lit+=vec3(1.74,.98,.4)*lights*(1.-.72*cover)*(1.-smoothstep(-.24,.01,light));
         lit+=vec3(.63,.135,.02)*exp(-abs(light+.147)*16.)*(.26+edge);
         air=vec3(.162,.537,1.12);
       }else if(i==1){base=pow(max(vec3(0.),texture2D(moon,vec2(uv.x,1.-uv.y)).rgb),vec3(.54));air=vec3(0.);}
       else if(i==2){base=largeMap(uv,1024.,512.);air=vec3(.97,.35,.12);}
       else if(i==3){
         uv.x+=clock*.0015+sin(uv.y*98.)*.0015;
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
       else if(i==7){base=smallMap(uv,0.,1024.);air=vec3(.0);}
       else{base=smallMap(uv,512.,1024.);air=vec3(1.,.64,.28);}
       float grain=noise(uv*vec2(2135.,1067.))-.5;
       if(ready<.5)base=mix(vec3(.18,.26,.38),air*.7+.24,.59+.19*sin(row*36.));
       float noon=sqrt(max(0.,light));
       float near=1.-smoothstep(1.3,3.9,d);
       base*=1.+near*grain*(i==1||i==2||i==7?.145:.032);
       float dusk=smoothstep(-.25,.12,light);
       vec3 color=base*(vec3(.095,.126,.208)+noon*vec3(1.06,.99,.92));
       color+=air*(.54*edge+.114*near)*dusk;
       if(i==1||i==7)color+=vec3(.132,.149,.204)*edge*(.5+near);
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
         if(i!=1&&i!=7&&i!=9&&l<1.06&&t<dist){
           float sunward=clamp(.48-.64*dot(off/r,sun),0.,1.);
           vec3 hue=i==0?vec3(.14,.52,1.23):i==2?vec3(.85,.24,.053):vec3(.51,.62,.76);
           halo=hue*sunward*(.61*exp(-abs(1.-l)*189.)+.19*exp(-abs(1.-l)*62.));
           air=t;
         }
         if(l>1.)continue;
         t-=sqrt(max(0.,r*r-q));
         if(t>0.&&t<dist){dist=t;hit=i;limb=length(v)/r;}
       }
       if(hit>=0){
         vec3 n=normalize((eye-bodies[hit].xyz)+dir*dist);
         col=rock(hit,n,-dir,sun,limb);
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
             col=mix(col,mix(vec3(.18,.156,.13),vec3(1.,.894,.71),light)*grain,fade*gap*(r>1.94?.6:.87));
           }
         }
       }
       if(haze>.01){
         float h=clamp(dot(dir,axes[1]),0.,1.);
         float glow=max(0.,dot(dir,sun));
         vec3 dusk=mix(skyTint,skyTint*vec3(.47,.534,.67),pow(h,.45));
         float striation=noise(dir.xz/(h+.29)*3.8+vec2(clock*.005,0.))-.5;
         dusk+=pow(glow,6.)*vec3(.39,.23,.15)+striation*.092;
         col=mix(dusk,col,(1.-haze)*(.37+.6*h));
       }
       if(speed>.01)col+=vec3(.083,.112,.19)*smoothstep(.34,1.,dot(axis,dir))*speed;
       gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
       #include <colorspace_fragment>
     }`
 }));
 sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky);
 return {sky,uniforms,tick(t,dir,speed){
   uniforms.clock.value=t;uniforms.axis.value.copy(dir);uniforms.speed.value=speed
 },dispose(){
   sky.removeFromParent();sky.material.dispose();atlas.dispose()
 }}
}
