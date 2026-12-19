import {streetGloss} from './streetGloss.js';
import {masonry,lamp} from './civic.js';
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

// Keep the wear fixed to the car, including the sliding doors, while the
// lamps and reflected building fronts stay fixed to the street.
export function coachPaint(T,shared,roadMap){
 const mat=new T.MeshLambertMaterial();
 mat.uniforms={...shared,roadMap};
 mat.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,mat.uniforms);
   const pass='varying vec4 tint;varying vec3 coach,point;\n';
   shader.vertexShader=pass+'attribute vec4 dye;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     tint=dye;coach=position;
     #ifdef USE_INSTANCING
       coach=(instanceMatrix*vec4(position,1.)).xyz;
     #endif
     point=(modelMatrix*vec4(coach,1.)).xyz;
     #include <project_vertex>`);
   shader.fragmentShader=sunlight+streetGloss+pass+'uniform sampler2D roadMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 d=point-cameraPosition;
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     float sun=clears(point),h=point.y-10.44;
     vec3 lit=reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*sun+.012;
     vec3 base=tint.rgb*lit;
     float nearCar=1.-smoothstep(19.,47.,length(d));
     if(tint.w>.5&&tint.w<1.5)base=tint.rgb*2.36;
     else if(tint.w>5.5&&nearCar>0.){
       // A row of opal fittings over the centre aisle. Use coach
       // coordinates so the warm pools move with the ceiling.
       vec3 eye=normalize(d);
       vec3 fixture=vec3(0.,2.781,sign(coach.z)*(.522+2.09*min(2.,floor((abs(coach.z)+.523)/2.09))));
       vec3 delta=fixture-coach;
       vec3 beam=normalize(delta);
       float spread=.64+dot(delta,delta);
       float lamp=max(dot(beam,N),0.)/spread;
       vec3 ray=reflect(eye,N);
       float rim=pow(1.-clamp(dot(N,-eye),0.,1.),4.);
       bool metal=tint.w>9.5&&tint.w<10.5;
       bool leather=tint.w>10.5;
       bool timber=tint.w<7.5;
       bool board=tint.w<6.5;
       bool seat=tint.w>7.5&&tint.w<8.5;
       vec2 q=abs(N.y)>.65?coach.xz:(abs(N.x)>.56?coach.yz:coach.xy);
       float grain=texture2D(roadMap,q*vec2(2.12,.18)).r;
       float curl=texture2D(roadMap,q*vec2(.777,.287)).r;
       vec3 fine=texture2D(roadMap,q*2.861).rgb;
       float finish=metal?.47:seat?.082:timber?.063:.031;
       float shade=.469+.531*smoothstep(.725,1.57,coach.y);
       float aisle=1.-smoothstep(.724,1.213,abs(coach.x));
       vec3 dye=tint.rgb;
       if(timber){
         float knot=sin(q.x*271.+grain*5.+2.*sin(12.*q.y)+curl*3.);
         dye*=.422+.807*grain+.321*curl+.078*knot*(1.-smoothstep(.009,.043,fwidth(q.x)));
         if(board){
           float period=abs(coach.z)<2.12?.148:.146;
           float seam=abs(fract(coach.x/period)-.5)*period;
           vec2 pin=vec2(abs(seam-.036),abs(fract(coach.z/1.431+.5)-.5)*1.431);
           float stud=1.-smoothstep(.003,.005+fwidth(q.x),length(pin));
           dye=mix(dye,vec3(.29,.141,.054),stud*(1.-smoothstep(.003,.018,fwidth(q.x))));
           shade*=.54+.77*aisle;
           dye*=.74+.48*smoothstep(0.,.011,seam);
           finish+=aisle*.088;
         }
       }
       if(seat||leather){
         float weave=sin(q.x*764.)*cos(q.y*719.)*(1.-smoothstep(.002,.008,fwidth(q.x)));
         dye*=.753+.49*fine.r+.11*weave;
         float piped=abs(fract((abs(coach.z)-2.727)/.566+.5)-.5);
         if(seat)dye*=.71+.29*smoothstep(.014,.058,piped);
       }
       vec3 honey=vec3(1.,.628,.316);
       vec3 spill=vec3(.235,.147,.086)+honey*(lamp*2.19+.26/spread);
       vec3 inside=dye*(lit*.715+spill)*shade;
       if(metal)inside*=vec3(.361,.274,.167);
       float hot=pow(max(dot(ray,beam),0.),metal?49.:31.)/spread;
       vec3 windowLight=mix(air(ray),streetView(point,ray,metal?1.05:2.65),.74*streetReady);
       float sideWindow=smoothstep(.071,.492,abs(ray.x));
       vec3 varnish=mix(vec3(.16,.116,.071),windowLight,sideWindow)+honey*hot*3.7;
       inside+=varnish*(finish+.13*rim)*(metal?vec3(.92,.537,.186):vec3(.53))*(.71+.61*fine.r);
       base=mix(base,inside,nearCar);
     }
     else if(tint.w>1.5&&nearCar>0.){
       vec2 q=vec2(abs(N.z)>.6?coach.x:coach.z,coach.y);
       bool timber=tint.w>3.5&&tint.w<4.5;
       bool metal=tint.w>4.5;
       vec2 st=timber?q*vec2(.122,2.34):q*vec2(.72,.54);
       vec3 patina=texture2D(roadMap,st).rgb;
       float fine=texture2D(roadMap,q*vec2(2.9,.477)).r;
       float drip=texture2D(roadMap,q*vec2(1.81,.126)).r;
       float grime=(1.-smoothstep(.36,1.03,h))*.59;
       float gloss=metal?.56:timber?.035:.142;
       float depth=patina.r-.49;
       vec3 enameled=base*(.96+.45*depth+.14*(drip-.53)+.16*(fine-.5));
       enameled*=1.-.77*grime;
       vec3 r=reflect(normalize(d),normalize(N+vec3((fine-.5)*.027,depth*.047,(fine-.5)*.016)));
       float rim=pow(1.-clamp(dot(-normalize(d),N),0.,1.),4.);
       vec3 shops=streetReady*streetView(point,r,(metal?.64:2.34)+grime+depth);
       vec3 polish=shops*(gloss+.287*rim)*(1.-grime);
       float spark=pow(max(0.,dot(r,normalize(west))),metal?154.:79.)*sun;
       enameled+=(polish+vec3(1.,.694,.326)*spark*(metal?2.6:.27))*(metal?tint.rgb*1.28+.22:vec3(1.));
       base=mix(base,enameled,nearCar);
     }
     outgoingLight=mist(base,d);
     #include <opaque_fragment>`)
 };
 mat.customProgramCacheKey=()=>'swanston-coach';
 return mat
}

// The centre floor is two steps below the saloons over the bogies.
export function saloon(T,parent,mat,glass){
 const m=masonry(T,parent,mat),{box,bar,at}=m;
 const panes=masonry(T,parent,glass);
 const cord=masonry(T,parent,mat),knob=masonry(T,parent,mat);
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
     if(j%2===0){
       box(0,2.833,.522+j*1.045,.431,.083,.27,brass);
       box(0,2.799,.522+j*1.045,.37,.113,.222,lamp+0xffe9c3)
     }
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
     for(const sign of [-1,1])cord.bar(.837,0,.251,.837,.055,sign*1.921,.012,0xae482a);
     knob.bar(.837,-.106,.251,.837,.025,.251,.027,brass,8);
     knob.bar(.837,-.108,.179,.837,-.108,.325,.033,0xb83313,8);
     for(const sign of [-1,1])bar(.837,2.674,1.921*sign,.837,2.674,6.071*sign,.012,0xae482a)
   }else bar(.837,2.619,-6.071,.837,2.619,6.071,.012,0xae482a);
   for(const z of [-1.922,1.922]){
     bar(.947,.737,z,.947,2.9,z,.026,brass,8);
     bar(.947,1.131,z,1.24,1.131,z,.031,brass,8);
     bar(.947,2.637,z,.517,2.803,z,.027,brass,8)
   }
   box(.94,1.738,1.917,.127,.169,.074,brass);
   box(.902,1.738,1.911,.088,.092,.083,0xbc3517)
 }
 // Leave room for a passenger to turn below the first pair of grips.
 const stations=[-1.449,-.466,-.021,.431,.88,1.329,1.778];
 at(0,0,0);
 for(const s of [-1,1]){
   const x=.513*s;
   bar(x,2.796,-1.965,x,2.796,1.985,.019,brass,8);
   for(const z of [-1.921,.221,1.923])bar(x,2.795,z,x,2.965,z,.024,brass,8);
   for(const z of stations)bar(x,2.796,z-.032,x,2.796,z+.032,.032,brass,8)
 }
 m.finish(false);panes.finish(false);
 const pull=cord.finish(false),grip=knob.finish(false),strap=masonry(T,new T.Group(),mat);
 for(const v of [-1,1])strap.bar(0,0,0,0,-.295,.072*v,.013,0xb553324,6);
 strap.bar(0,-.296,-.079,0,-.296,.079,.022,cream,10);
 for(const v of [-1,1])strap.bar(0,-.296,.073*v,0,-.296,.083*v,.024,brass,8);
 const loop=new T.InstancedMesh(strap.finish(false).geometry,mat,14),hinge=new T.Matrix4();
 loop.receiveShadow=true;parent.add(loop);
 function handles(pitch){
   let i=0;
   hinge.makeRotationX(-pitch);
   for(let s=-1;s<=1;s+=2)for(const z of stations)
     loop.setMatrixAt(i++,hinge.setPosition(.513*s,2.796,z));
   loop.instanceMatrix.needsUpdate=true
 }
 handles(0);
 let last=0,pitch=0,swing=0;
 return (car,dt)=>{
   const acceleration=dt?(car.speed-last)/dt:0;last=car.speed;
   // A damped pendulum under the tram's longitudinal acceleration.
   swing+=dt*(Math.max(-3,Math.min(3,acceleration))/.295-33.25*pitch-2.49*swing);
   const angle=pitch+dt*swing;
   if(Math.abs(angle-pitch)>.00001)handles(angle);
   pitch=angle;car.swayZ=-.296*Math.sin(pitch);
   car.swayY=.296*(1-Math.cos(pitch));
   car.pull=Math.max(0,(car.pull||0)-dt);
   const tension=Math.sin(Math.PI*Math.min(1,car.pull/.421))**2;
   pull.scale.y=1+tension*2.375;
   grip.position.y=pull.position.y=2.674-.055*pull.scale.y
 }
}
