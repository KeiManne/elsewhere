import {bell} from './tramBell.js';
import {streetGloss} from './streetGloss.js';
import {reliefMap} from './relief.js';
import woodUrl from './surfaces/oak.webp';
import seatHide from './surfaces/grainLeather.webp';
import steel from './surfaces/brushed.webp';
import {masonry} from './civic.js';
import {sunlight} from './yarraLight.js';

const cream=0x9f2d699,oak=0x7b1784c,teak=0x7754328,walnut=0x7512c20;
const brass=0xae1af61,dark=0x9261f18,stitch=0x8b79769,vinyl=0x82a5947;

// The sun can clear the roof of a building and then run down the aisle.
// Keep the cab visible behind the passing buildings.
export function tramGlass(T,shared){
 return new T.ShaderMaterial({
   uniforms:shared,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`
     varying vec3 p,N,frame;
     void main(){
       frame=position;p=(modelMatrix*vec4(position,1.)).xyz;
       N=mat3(modelMatrix)*normal;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:sunlight+streetGloss+`
     varying vec3 p,N,frame;
     void main(){
       vec3 d=normalize(p-cameraPosition),n=normalize(N);
       float edge=1.-abs(dot(n,d));
       vec3 r=reflect(d,n);
       float glint=pow(max(dot(r,normalize(west)),0.),196.)*clears(p);
       vec3 sky=min(vec3(2.),atmosphere(r));
       float view=streetReady*(1.-smoothstep(24.,49.,distance(p,cameraPosition)));
       if(view>0.)sky=mix(sky,streetView(p,r,.42),view);
       // The old rubber blade leaves a clean arc on the driver's glass.
       float shelter=step(10.,abs(frame.z));
       float cab=smoothstep(7.31,7.33,abs(frame.z))*(1.-shelter);
       vec2 q=vec2(frame.x*sign(frame.z)+.419,frame.y-1.721);
       float radius=length(q);
       float wipe=smoothstep(.16,.21,radius)*(1.-smoothstep(.94,.967,radius))*smoothstep(-.096,-.067,q.x);
       float streak=.5+.5*sin(321.*radius);
       float veil=cab*(1.-wipe)*(.009+.018*streak);
       float film=mix(.133,.056,cab*(.7+.3*wipe))+.082*shelter;
       gl_FragColor=vec4(.018+sky*.78+vec3(2.5,1.7,.82)*glint,film+veil+.47*edge*edge+.28*glint);
       #include <colorspace_fragment>
     }`})
}

// Grain, lamp pools and contact shadows ride with the coach. The reflection
// samples the street in world space, including on the southbound car.
export function coachPaint(T,scene,shared){
 const mat=new T.MeshLambertMaterial();
 const wood=reliefMap(T,scene,woodUrl,true),hide=reliefMap(T,scene,seatHide,true),metal=reliefMap(T,scene,steel,true);
 mat.loadCabin=()=>{wood.load();hide.load();metal.load()};
 mat.uniforms={...shared,woodSkin:{value:wood.plate},woodReady:wood.loaded,
   cushionSkin:{value:hide.plate},hideReady:hide.loaded,polishSkin:{value:metal.plate},metalReady:metal.loaded};
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,mat.uniforms);
   const pass='varying vec4 tint;varying vec3 coach,point;varying mat3 basis;\n';
   shader.vertexShader=pass+'attribute vec4 dye;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     tint=dye;coach=position;
     basis=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
     #ifdef USE_INSTANCING
       coach=(instanceMatrix*vec4(position,1.)).xyz;
     #endif
     point=(modelMatrix*vec4(coach,1.)).xyz;
     #include <project_vertex>`);
   shader.fragmentShader=sunlight+streetGloss+pass+'uniform sampler2D woodSkin,cushionSkin,polishSkin;uniform float woodReady,hideReady,metalReady;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 d=point-cameraPosition;
     vec3 N=inverseTransformDirection(normal,viewMatrix)*basis;
     float sun=clears(point);
     vec3 lit=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*sun+.012;
     vec3 base=tint.rgb*lit;
     float nearCar=1.-smoothstep(19.,47.,length(d));
     if(tint.w>.5&&tint.w<1.5)base=tint.rgb*2.36;
     else if(tint.w>11.5){
       vec3 skinN=normalize(N),eye=normalize(-d*basis);
       vec3 lamp=vec3(-.48,.87,-.12);
       float arc=max(0.,.35+.65*dot(skinN,lamp));
       float spec=pow(max(0.,dot(skinN,normalize(eye+lamp))),24.);
       float rim=pow(1.-max(0.,dot(eye,skinN)),3.);
       base=tint.rgb*(.36*lit+vec3(.239,.17,.136)+arc*vec3(.99,.84,.72));
       base+=(.058*spec+.106*rim)*vec3(1.,.82,.694);
     }
     else if(nearCar>0.&&tint.w>1.5){
       vec3 a=abs(N);
       vec3 U=a.x>max(a.z,a.y)?vec3(0.,0.,1.):vec3(1.,0.,0.);
       vec3 V=a.y>=max(a.x,a.z)?vec3(0.,0.,1.):vec3(0.,1.,0.);
       vec2 q=vec2(dot(coach,U),dot(coach,V));
       bool metal=abs(tint.w-10.)<.5||abs(tint.w-5.)<.5;
       bool fabric=abs(tint.w-8.)<.5||tint.w>10.5;
       bool plank=abs(tint.w-6.)<.5;
       bool timber=plank||abs(tint.w-7.)<.5||abs(tint.w-4.)<.5;
       bool post=tint.w>2.5&&tint.w<3.5&&coach.y>1.51&&coach.y<2.62;
       bool grip=tint.w>8.5&&tint.w<9.5&&coach.y>2.32;
       vec2 st=(plank||post)?q.yx:q;
       float period=abs(coach.z)<2.12?.148:.146;
       if(plank)st+=vec2(.337,.571)*floor(q.x/period+.5);
       vec4 t;
       if(timber||post)t=(texture2D(woodSkin,st*vec2(1.21,1.56))-.5)*woodReady;
       else if(fabric)t=(texture2D(cushionSkin,st*1.921)-.5)*hideReady;
       else t=(texture2D(polishSkin,st*vec2(1.31,2.05))-.5)*metalReady;
       vec2 delta=(post||plank)?t.bg:t.gb;
       vec3 bump=U*delta.x+V*delta.y;
       vec3 n=normalize(N+(bump-N*dot(bump,N))*(timber?.55:fabric?.93:metal?.43:.15));
       vec3 eye=normalize(d*basis);
       vec3 r=reflect(eye,n);
       float fres=pow(1.-max(0.,dot(n,-eye)),3.);
       float rough=clamp((metal?.197:timber?.318:fabric?.431:.413)+.53*t.a,.105,.664);
       vec3 key=vec3(0.,2.769,(coach.z<0.?-1.:1.)*(.522+2.09*min(2.,floor((abs(coach.z)+.523)/2.09))));
       vec3 off=key-coach;
       float area=.024+rough*rough*.88;
       float spec=area/(area+1.-min(1.,dot(r,normalize(off))));
       vec3 ray=basis*r;
       vec3 worldLight=mix(air(ray),streetView(point,ray,rough*4.68),.72*streetReady);
       vec3 lampFlash=vec3(1.,.655,.313)*spec*spec*(1.49/(.21+dot(off,off)));
       float window=clamp(abs(r.x)*1.44,0.,1.)*smoothstep(-.27,.433,r.y);
       vec3 refl=lampFlash+mix(vec3(.123,.063,.032),worldLight,window)*(.88-.7*rough);
       vec3 x=base;
       if(tint.w>5.5){
         float spread=.64+dot(off,off);
         float lamp=max(dot(normalize(off),n),0.)/spread;
         vec3 spill=vec3(.235,.147,.086)+vec3(1.,.628,.316)*(lamp*2.19+.26/spread);
         float shade=.469+.531*smoothstep(.725,1.57,coach.y);
         vec3 dye=tint.rgb;
         float aisle=1.-smoothstep(.724,1.213,abs(coach.x));
         if(plank){
           float seam=abs(fract(coach.x/period)-.5)*period;
           vec2 pin=vec2(abs(seam-.036),abs(fract(coach.z/1.431+.5)-.5)*1.431);
           float stud=1.-smoothstep(.003,.005+fwidth(q.x),length(pin));
           dye=mix(dye,vec3(.29,.141,.054),stud*(1.-smoothstep(.003,.018,fwidth(q.x))));
           shade*=.54+.77*aisle;
           dye*=.74+.48*smoothstep(0.,.011,seam);
         }
         if(abs(tint.w-8.)<.5){
           float seam=abs(fract((abs(coach.z)-2.727)/.566+.5)-.5);
           dye*=.71+.29*smoothstep(.014,.058,seam);
         }
         x=dye*(lit*.715+spill)*shade;
         if(metal)x*=vec3(.361,.274,.167);
         x+=refl*(.04+.08*fres+(plank?.067*aisle:0.));
       }else{
         float grime=(1.-smoothstep(.36,1.03,coach.y))*.59;
         float spark=pow(max(0.,dot(ray,normalize(west))),metal?154.:79.)*sun;
         vec3 polish=worldLight*((metal?.44:timber?.035:.142)+.287*fres)*(1.-grime);
         x*=1.-.77*grime;
         x+=(polish+vec3(1.,.694,.326)*spark*(metal?2.6:.27))*(metal?tint.rgb*1.28+.22:vec3(1.));
       }
       if(timber){
         x*=vec3(.76,.70,.63)*clamp(1.+1.34*t.r*vec3(.82,1.,1.23),.26,1.81);
         x+=refl*(.061+.23*fres)*(.9-.94*t.a);
       }else if(metal){
         x=x*.397+refl*vec3(.89,.56,.211)*(.92-1.49*t.a)+vec3(.033,.016,.004);
       }else if(fabric){
         x=x*.656*clamp(1.+1.66*t.r,.38,1.74)+refl*(.032+.19*fres)*(.89-.87*t.a);
       }else if(post){
         x=x*vec3(.253,.126,.089)*clamp(1.+1.86*t.r,.18,1.83)+refl*(.064+.22*fres);
       }else if(grip)x=x*vec3(1.,.96,.901)*(.951+.44*t.r)+refl*.143;
       else x=x*clamp(.838+.71*t.r,.39,1.2)+refl*(.03+fres*.106);
       float up=coach.y,az=abs(coach.z);
       float floorShade=1.-.54*exp(-abs(abs(coach.x)-1.08)*6.)-.24*exp(-abs(az-1.83)*8.);
       float occlude=1.;
       if(plank)occlude=clamp(floorShade,.23,1.);
       else if(az<2.09&&abs(coach.x)>1.06){
         float uprights=min(min(abs(coach.z-.752),abs(coach.z+.867)),abs(az-2.052));
         float bead=abs(up-1.48);
         occlude*=.72+.28*smoothstep(.018,.12,uprights);
         occlude*=.64+.36*smoothstep(.0,.126,bead);
         occlude*=.42+.58*smoothstep(.74,1.064,up);
         occlude*=.72+.28*smoothstep(.02,.26,abs(up-2.619));
       }
       if(fabric)occlude*=.55+.45*smoothstep(.0,.25,abs(up-1.532)+abs(abs(coach.x)-1.063));
       if(up>2.89)occlude*=.58+.42*smoothstep(.0,.25,abs(fract((az-.526)/1.045+.5)-.5));
       if(az>2.09&&abs(coach.x)<.99&&up<1.36)occlude*=.46+.54*smoothstep(.281,.56,abs(abs(coach.x)-.79));
       if(up>2.79&&abs(coach.x)>.2)occlude*=.77+.23*smoothstep(.0,.14,abs(abs(coach.x)-1.002));
       x*=occlude;
       if(plank){
         float zone=abs(coach.x);
         float noon=.25+.75*smoothstep(.12,.84,sun);
         float rim=pow(clamp(.25+abs(r.y),0.,1.),1.1);
         vec3 wash=vec3(.078,.083,.082)*(.38+noon)*(.57+.48*rim)*max(0.,.48+t.r*.47);
         x+=wash*occlude*(.39+.52*smoothstep(.18,.77,zone))*clamp(.58-.94*t.a,.06,1.3);
       }
       if(metal){
         float bar=pow(clamp(1.-abs(r.y-.126),0.,1.),26.);
         x+=vec3(.46,.269,.088)*bar*(.78-1.14*t.a);
         if(up<2.83&&up>1.08) x*=.82+.18*smoothstep(.0,.13,abs(up-2.75));
       }
       base=mix(base,x,nearCar);
     }
     outgoingLight=mist(base,d);
     #include <opaque_fragment>`)
 };
 mat.customProgramCacheKey=()=>'swanston-coach';
 return mat
}

// Leave room for a passenger to turn below the first pair of grips.
const stations=[-1.449,-.466,-.021,.431,.88,1.329,1.778];

// The centre floor is two steps below the saloons over the bogies.
export function saloon(T,parent,mat,glass){
 const m=masonry(T,parent,mat),{box,bar,at}=m;
 const panes=masonry(T,parent,glass);
 box(0,.691,0,2.371,.157,4.175,0x741281c);
 box(0,2.979,0,2.374,.072,12.627,cream);
 for(let i=-7;i<=7;i++)box(i*.148,.776,0,.134,.018,4.029,i%3?0x6815034:0x68a583b);
 for(const s of [-1,1]){
   const t=s<0?Math.PI:0;
   at(0,0,0,t);
   box(0,.854,4.214,2.344,.422,4.214,teak);
   for(let i=-7;i<=7;i++)box(i*.146,1.078,4.237,.136,.021,4.166,i%2?0x6623420:0x678492d);
   box(0,.853,1.976,2.307,.146,.27,oak);
   for(const k of [-1,1]){
     box(.944*k,.79,0,.027,.012,3.828,brass);
     for(let j=0;j<4;j++)box(.336*k,.929,1.919+j*.041,.615,.009,.017,dark)
   }
   box(0,.929,1.868,2.311,.026,.061,brass);
   box(0,1.084,2.14,2.311,.041,.07,brass);
   box(0,1.984,6.306,2.311,1.933,.096,oak);
   box(0,2.197,6.246,.632,.796,.064,dark);
   for(const x of [-.84,.84]){
     box(x,1.451,4.263,.576,.164,3.611,vinyl);
     box(x,1.49,4.263,.583,.025,3.607,stitch);
     box(x,1.317,4.263,.506,.267,3.57,teak);
     box(x*1.319,1.746,4.27,.115,.527,3.686,vinyl);
     box(x*1.31,2.026,4.27,.145,.062,3.716,oak);
     for(let j=0;j<6;j++)box(x,1.534,2.729+j*.566,.558,.009,.012,walnut);
     bar(x*.685,1.08,2.305,x*.685,2.913,2.305,.024,brass,8);
     bar(x*.685,1.631,2.305,x*1.309,1.631,2.305,.029,brass,8)
   }
   for(let j=0;j<6;j++){
     box(0,2.903,.526+j*1.045,2.358,.087,.067,teak);
   }
   for(let j=0;j<4;j++)panes.face([1.194*s,1.78,(2.122+1.041*j)*s],[1.194*s,1.78,(3.118+1.041*j)*s],
     [1.194*s,2.723,(3.118+1.041*j)*s],[1.194*s,2.723,(2.122+1.041*j)*s],0);
   box(1.127,1.802,4.207,.167,.081,4.273,oak);
   // Edge of the dropped platform and the step well.
   box(-1.155,.681,0,.306,.155,4.127,dark);
   box(-1.209,.631,0,.259,.069,4.104,oak);
   box(-1.303,.672,0,.088,.03,4.108,brass);
   bar(.513,2.801,-5.99,.513,2.801,5.99,.021,brass,8);
   // The offside cord has a grip level with the drop-centre doorway.
   // Keep the outer end fixed to the roof as the grip travels.
   if(s>0){
     for(const sign of [-1,1]){
       const z=1.921*sign;
       bar(.218,2.674,z,.837,2.674,z,.018,brass,10);
       bar(.218,2.674,z,.218,2.898,z,.013,brass,8);
       bar(.218,2.652,z,.218,2.693,z,.028,brass,10);
       bar(.837,2.674,z,.837,2.674,6.071*sign,.012,0xae482a)
     }
   }else bar(.837,2.619,-6.071,.837,2.619,6.071,.012,0xae482a);
   for(const z of [-1.922,1.922]){
     bar(.947,.737,z,.947,2.9,z,.026,brass,8);
     bar(.947,1.131,z,1.24,1.131,z,.031,brass,8);
     bar(.947,2.637,z,.517,2.803,z,.027,brass,8)
   }
   box(.94,1.738,1.917,.127,.169,.074,brass);
   box(.902,1.738,1.911,.088,.092,.083,0xbc3517)
 }
 at(0,0,0);
 for(const s of [-1,1]){
   const x=.513*s;
   bar(x,2.796,-1.965,x,2.796,1.985,.019,brass,8);
   for(const z of [-1.921,.221,1.923])bar(x,2.795,z,x,2.965,z,.024,brass,8);
   for(const z of stations)bar(x,2.796,z-.032,x,2.796,z+.032,.032,brass,8)
 }
 m.finish(false);panes.finish(false);
}

export function handholds(T,parent,mat,shared){
 const stopBell=bell(T,parent,mat,shared);
 let geo=shared?.strap;
 if(!geo){
   const strap=masonry(T,new T.Group(),mat);
   for(const v of [-1,1])strap.bar(0,0,0,0,-.295,.072*v,.013,0xb553324,6);
   strap.bar(0,-.296,-.079,0,-.296,.079,.022,cream,10);
   for(const v of [-1,1])strap.bar(0,-.296,.073*v,0,-.296,.083*v,.024,brass,8);
   geo=strap.finish(false).geometry;
   if(shared)shared.strap=geo
 }
 const loop=new T.InstancedMesh(geo,mat,14),hinge=new T.Matrix4();
 loop.receiveShadow=true;parent.add(loop);
 // The regular boards under the first east grip. Its bearing, the bar and
 // the hand all use this matrix, including while the body rocks on its trucks.
 const angles=new Float32Array(14),rates=new Float32Array(14),handle=new T.Matrix4();
 let last,z;
 const update=(car,dt,reduced=false)=>{
   const reset=last===undefined||Math.abs(car.z-z)>1||dt>.12||reduced;
   const drive=dt&&!reset?Math.max(-3,Math.min(3,(car.speed-last)/dt))/.296:0;
   last=car.speed;z=car.z;
   const steps=Math.ceil(dt*120),h=steps?dt/steps:0;
   for(let i=0;i<angles.length;i++){
     const weight=i===7?(car.holding??1):0;
     const drag=2.19+.14*(i%4)+2.55*weight,k=32.67+(i*7%5)*.35+.83*weight;
     let angle=angles[i],v=rates[i];
     if(reset)angle=v=0;
     else for(let j=0;j<steps;j++){
       v+=h*(drive*Math.cos(angle)-k*Math.sin(angle)-drag*v);
       angle+=h*v
     }
     rates[i]=v;angles[i]=angle;
     hinge.makeRotationX(-angle).setPosition(i<7?-.513:.513,2.796,stations[i%7]);
     loop.setMatrixAt(i,hinge);
     if(i===7){
       car.swayZ=-.296*Math.sin(angle);
       car.swayY=.296*(1-Math.cos(angle));
       handle.makeRotationX(Math.PI/2-angle).setPosition(.513,2.5+car.swayY,-1.449-car.swayZ);
       car.handle=handle
     }
   }
   loop.instanceMatrix.needsUpdate=true;
   stopBell(car,dt,reduced)
 };
 update.loop=loop;
 return update
}
