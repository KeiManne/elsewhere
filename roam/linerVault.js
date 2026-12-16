import {reliefMap} from './relief.js';
// The postal deck meets the lower cantina on a short stone ramp.
export const drop=.54;
export function floorAtBar(x,z){
 return z>35.5&&z<54.5?6.45-drop*Math.max(0,Math.min(1,(-4.5-x)/2)):6.45
}

import {roomMaps,glossGLSL} from './roomLight.js';
import {cellar} from './linerCellar.js';
import {droidKit} from './linerDroids.js';
const {PI,cos,sin}=Math;
const clay=0xb99b7d,salt=0xd7bb95,soot=0x2a2525,brass=0xb77d43,iron=0x49453f,leather=0x6c3224;
const honey=0xffc16a,white=0xffedd2;

// Warm light escapes the acoustic chambers, and an oblique shaft crosses the
// dance floor from the louvres over the benches. The same projection lights
// the dust and the stone. No additional scene lights or render targets.
export const louvre=`
     float pane(vec3 p){
       vec2 uv=vec2(p.x-(54.-p.z)*.38,p.y+(54.-p.z)*.617);
       float frame=1.-smoothstep(1.,1.075,max(abs(uv.x+13.8)*.256,abs(uv.y-11.82)*1.06));
       float rib=smoothstep(.07,.146,abs(fract((uv.x+13.8)*.57)-.5));
       return frame*rib*smoothstep(.011,.095,abs(uv.y-11.72));
     }
`;
function limestone(T,noise,surface){
 return new T.ShaderMaterial({
   vertexColors:true,uniforms:{...roomMaps(T,'cantina'),renderMap:{value:surface.plate},plasterReady:surface.loaded,grain:{value:noise},courier:{value:new T.Vector3()},red:{value:new T.Vector3()},blue:{value:new T.Vector3()}},
   vertexShader:`
     varying vec3 wall,tint,normalW;
     void main(){
       vec4 p=modelMatrix*vec4(position,1.);
       wall=p.xyz;tint=color;normalW=mat3(modelMatrix)*normal;
       gl_Position=projectionMatrix*viewMatrix*p;
     }`,
   fragmentShader:`
     varying vec3 wall,tint,normalW;
     uniform sampler2D grain,bakedFloor,renderMap;
     uniform float plasterReady;
     uniform highp sampler3D bounceVolume;
     uniform vec3 roomOrigin,roomSize;
     uniform vec3 courier,red,blue;
     ${louvre}
     ${glossGLSL}
     // The feet and shoulders trace a softened shadow in the same
     // direction as the bars of light. An airborne courier clears the floor.
     float silhouette(vec3 p,vec3 actor,float width){
       vec3 d=p-actor;
       vec2 axis=vec2(.38,-1.)/.617;
       vec2 toFoot=d.xz+axis*(d.y+1.);
       float along=clamp(dot(toFoot,axis)/dot(axis,axis),.07,1.94);
       float spread=width*(.65+.4*smoothstep(.3,1.2,along));
       float dist=length(toFoot-axis*along);
       return smoothstep(spread*.58,spread+.13,dist);
     }
     float pool(vec3 delta,vec3 N){
       return (.26+.74*max(0.,dot(N,normalize(delta))))/(.78+dot(delta,delta));
     }
     void main(){
       vec3 p=wall,N=normalize(normalW),eye=normalize(cameraPosition-p);
       float h=p.y-5.91;
       vec2 uv=p.xz+vec2(.41*p.y,-p.y*.92);
       vec3 scratch=texture2D(grain,uv*.433).rgb;
       vec3 mottled=texture2D(grain,uv*.079).rgb;
       vec2 plasterUV=abs(N.y)>.68?p.xz:(abs(N.x)>.68?p.zy:p.xy);
       vec3 pores=(texture2D(renderMap,plasterUV*.456).rgb-.5)*plasterReady;
       vec3 fleck=abs(N.y)>.68?vec3(pores.g,0.,pores.b):(abs(N.x)>.68?vec3(0.,pores.b,pores.g):vec3(pores.gb,0.));
       N=normalize(N+fleck*.74);
       float pits=smoothstep(.69,.87,scratch.g*.72+scratch.b*.28);
       float edge=pow(1.-max(0.,dot(eye,N)),3.);
       float polish=step(.056,tint.r)*step(tint.g,tint.r*.62);
       vec3 paint=tint*clamp(1.+1.62*pores.r,.41,1.56)*(.48+.81*mottled.r+.26*scratch.r+.23*scratch.b-.4*pits);
       // A sample just inside the room keeps a wall from picking up the
       // colour behind it. Resolve fine occlusion on the sunken floor.
       vec3 probe=(p+N*.44-roomOrigin)/roomSize;
       vec3 bounce=N.y>.82&&h<.08 ? texture2D(bakedFloor,(p.xz-roomOrigin.xz)/roomSize.xz).rgb
                                  : texture(bounceVolume,probe).rgb;
       // The floor integrates a cosine hemisphere. A volume probe sees the
       // darker half of the sphere behind a wall as well as the open room.
       float wall=1.-smoothstep(.28,.82,abs(N.y));
       vec3 light=vec3(.014,.017,.024)+vec3(.019,.03,.058)*max(0.,dot(N,vec3(.6,.3,-.72)))+bounce*bounce*mix(1.95,2.95,wall);
       float arch=clamp(floor((p.z-45.59)/4.09+.5),-1.,1.)*4.09+45.59;
       vec3 fixture=vec3(-17.395,mix(11.13,10.096,step(2.,abs(arch-45.59))),arch)-p;
       float wash=pool(fixture,N)*smoothstep(11.2,16.8,-p.x);
       light+=vec3(1.,.61,.328)*wash*7.48*max(.114,dot(normalize(fixture),vec3(0.,1.,0.)));
       // The cast vault is sootier above the musicians' eyeline.
       float archTop=1.-smoothstep(-16.73,-16.21,p.x);
       float soot=archTop*smoothstep(3.,6.3,h+(p.z-45.6)*(p.z-45.6)*.049);
       light*=.59-.407*soot;
       light+=vec3(.133,.213,.278)*pool(vec3(-10.08,9.68,38.307)-p,N)*9.;
       light+=vec3(.34,.418,.413)*pool(vec3(p.x<-10.7?-14.353:-6.737,8.781,38.28)-p,N)*2.6;
       light+=vec3(.91,.379,.113)*pool(vec3(-8.22,8.,50.9)-p,N)*3.54;
       light+=vec3(.78,.39,.135)*pool(vec3(-13.,8.,51.25)-p,N)*2.68;
       light+=vec3(.415,.69,.98)*pool(vec3(-2.6,9.6,45.68)-p,N)*10.;
       vec3 sun=normalize(vec3(-.38,.617,1.));
       float ray=pane(p);
       if(ray>.001&&h<2.5){
         float shadow=min(silhouette(p,courier,.46),min(silhouette(p,red,.5),silhouette(p,blue,.5)));
         ray*=mix(.09,1.,shadow);
       }
       light+=vec3(1.,.749,.426)*ray*(.22+max(0.,dot(N,sun))*2.4);
       float ao=.65+.35*smoothstep(0.,.64,h);
       if(N.y>.82&&h<.61){
         vec2 q=vec2(p.x,p.z*.775)*.84;
         vec2 tile=fract(q);
         float seam=min(min(tile.x,1.-tile.x),min(tile.y,1.-tile.y));
         float wear=smoothstep(.004,.015+scratch.r*.009,seam);
         paint*=.62+wear*(.31+.21*fract(sin(dot(floor(q),vec2(57.43,71.67)))*342.55));
         float d=length(p.xz-vec2(-10.51,45.68));
         // Two inlaid rings worn through on the busy side of the room.
         float band=abs(abs(d-3.25)-.091);
         paint=mix(paint,vec3(.37,.212,.083),(.28+.67*scratch.r)*(1.-smoothstep(.012,.035,band)));
         float margin=min(min(54.2-p.z,p.z-35.9),p.x+16.66);
         ao=.18+.82*smoothstep(-.21,1.65,margin);
         ao*=.57+.43*smoothstep(.05,1.62,abs(p.z-38.54));
         ao*=.34+.66*smoothstep(.15,1.67,length(p.xz-vec2(-13.,45.7)));
         vec2 table=vec2(p.x< -10.6?-13.02:-8.22,50.96);
         ao*=.22+.78*smoothstep(.3,1.71,distance(p.xz,table));
         float water=smoothstep(.4,.68,mottled.r+.09*scratch.g);
         vec3 reflected=reflect(-eye,N);
         vec3 glint=vec3(1.,.687,.337)*pow(max(0.,dot(reflected,sun)),14.)*ray;
         glint+=vec3(.73,.384,.16)*exp(-abs(reflected.z-(arch-p.z)*.19)*11.)*max(0.,-reflected.x);
         // The three shades and their reed stacks reflect in the worn
         // limestone. Each pool breaks apart at the tile joints.
         vec3 view=reflected+vec3(scratch.r-.5,0.,mottled.b-.5)*.105;
         if(view.x<-.16){
           float span=(-18.33-p.x)/view.x;
           vec3 q=p+span*view;
           float centre=clamp(floor((q.z-45.59)/4.09+.5),-1.,1.)*4.09+45.59;
           vec2 bulb=vec2((q.z-centre)*1.76,q.y-(abs(centre-45.59)>2.?10.:11.1));
           float reeds=exp(-abs(fract((q.z-centre)*.848)-.48)*13.);
           glint+=vec3(1.,.529,.209)*(.31*reeds*exp(-abs(q.y-8.71))+.823*exp(-.67*dot(bulb,bulb)))*wear;
         }
         light+=glint*water*2.86;
       }
       // Rebuild the darker edges from foot traffic, hand grease around the
       // rail, and reflected light from the condensation pipes in the room.
       float bench=smoothstep(49.9,53.4,p.z);
       float cellar=1.-smoothstep(36.,40.4,p.z);
       float scuff=smoothstep(.32,.74,scratch.r+.218*mottled.g);
       paint*=.67+.23*scuff+.115*scratch.g;
       float dustBand=1.-smoothstep(.051,.364+.317*scratch.g,h);
       if(N.y<.5)paint*=1.-.52*dustBand;
       vec3 colour=paint*light*ao;
       if((cellar>.02||N.y>.82)&&h<2.87){
         vec3 r=reflect(-eye,N);
         vec3 image=roomReflection(p,r,.34+.37*mottled.b);
         colour+=image*(cellar*(.037+edge*.17)+edge*.36)*(.59+.48*scuff)*ao;
       }
       colour*=.937-.38*bench*smoothstep(2.21,3.32,h);
       colour*=1.-cellar*.639*(1.-smoothstep(35.5,38.32,p.z));
       float burrow=smoothstep(-17.81,-14.61,p.x);
       colour*=mix(vec3(.851,.97,1.06),vec3(1.),burrow);
       float jamb=1.-smoothstep(.18,1.89,abs(abs(p.z-45.68)-3.96));
       colour*=1.-.71*smoothstep(-9.7,-4.54,p.x)*jamb;
       colour*=.44+.56*smoothstep(.04,1.2,min(p.z-35.7,54.29-p.z));
       colour*=1.-.53*smoothstep(3.8,7.,h);
       colour+=edge*(.023+.045*polish)*vec3(.71,.78,.83)*ao;
       colour+=vec3(1.,.674,.35)*polish*.32*pow(max(0.,dot(reflect(-eye,N),sun)),11.);
       float haze=0.;
       vec3 path=(cameraPosition-p)*min(1.,18./length(cameraPosition-p));
       float v=.18+.64*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
       for(int i=0;i<8;i++){
         vec3 q=p+(float(i)+v)*.125*path;
         haze+=pane(q)*(1.-smoothstep(-8.,-6.,q.x));
       }
       colour+=vec3(.031,.025,.0136)*haze*length(path)*.095;
       colour+=vec3(.003,.005,.008)*min(1.,length(path)*.078);
       gl_FragColor=vec4(colour,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })
}

// Work in metres above the old deck. The whole room sits one step below it.
export function vault(T,club,noise,block,clayPlate){
 const d=droidKit(T),{box,round,strip,peg,cap,tube,part}=d;
 const clayFinish=limestone(T,noise,reliefMap(T,club,clayPlate));
 function batch(){
   const g=d.mount(club,0,6.45,0);
   for(const m of g.children)if(m.material.toneMapped)m.material=clayFinish;
   return g
 }
 function pipe(x,y,z,length,r,c=brass,axis=0){
   part(tube,c,x,y,z,2*r,length,2*r,axis===2?PI/2:0,0,axis===1?PI/2:0)
 }
 // A hollow arch with an actual reveal. Only the plaster above the spring
 // line is extruded. Two piers carry it down to a darker stone footing.
 function crown(r,spring,half,depth){
   const a=new T.Shape();
   a.moveTo(-half,0);a.lineTo(-r,0);a.absarc(0,0,r,PI,0,true);
   a.lineTo(half,0);a.lineTo(half,8-spring);a.lineTo(-half,8-spring);a.closePath();
   const top=new T.ExtrudeGeometry(a,{depth,curveSegments:12,bevelEnabled:true,bevelThickness:.038,bevelSize:.028,bevelSegments:2});
   return {top:top.translate(0,0,-depth/2),r,spring,half,depth}
 }
 function arch(x,z,{top,r,spring,half,depth},across=false){
   part(top,clay,x,spring,z,1,1,1,0,across?0:PI/2);
   for(const dir of [-1,1]){
     const k=dir*(half+r)*.5;
     const px=x+(across?k:0),pz=z+(across?0:k);
     for(const [y,w,h,b,c] of [[spring*.5,half-r,spring,depth,clay],[.39,half-r+.077,.78,depth+.12,iron],[.85,half-r+.13,.1,depth+.18,brass],[spring-.1,half-r+.09,.2,depth+.08,salt]])
       round(c,px,y,pz,across?w:b,h,across?b:w)
   }
 }
 // A sealed floor up to the edge of the ramp. The postal slab has a
 // matching opening. The inset view from the corridor is intentionally cool.
 box(0x998975,-13.52,-.09,45,14.06,.18,19.4);
 const slope=Math.atan(drop/2);
 box(0x9c8a70,-5.48,drop*.5-.076,45,Math.hypot(2,drop)+.085,.15,19.36,0,0,slope);
 for(const s of [-1,1]){
   box(brass,-5.5,drop*.5+.008,45.68+s*2.46,2.08,.026,.086,0,0,slope);
   strip(honey,-5.47,drop*.5+.045,45.68+s*2.46,.48,.022,.048,0,0,slope)
 }
 box(soot,-12,7.52,45,16.7,.26,19);
 for(let i=0;i<4;i++)pipe(-6.8-i*2.65,7.16,45,18.56,.15,iron,2);
 for(let i=0;i<6;i++)pipe(-12.4,7.16,37.63+i*.284,15.7,.064,i%2?brass:iron,1);
 // The old engine room. An oval opening in the refractory lining
 // exposes the three reed stacks. The musicians stand in one recess.
 box(0x322b29,-20.18,3.99,45.01,.45,8,19.41);
 const proscenium=new T.Shape();
 proscenium.moveTo(-7.3,0);proscenium.lineTo(-6.027,0);
 proscenium.bezierCurveTo(-5.525,4.26,5.525,4.26,6.027,0);
 proscenium.lineTo(7.3,0);proscenium.lineTo(7.3,5.27);proscenium.lineTo(-7.3,5.27);
 proscenium.closePath();
 const brow=new T.ExtrudeGeometry(proscenium,{curveSegments:23,depth:1.96,bevelSize:.083,bevelThickness:.076,bevelSegments:3});
 part(brow,clay,-18.941,2.764,45.59,1,1,1,0,PI/2);
 for(const s of [-1,1]){
   for(let j=0;j<3;j++){
     const z=45.59+s*(6.348+.32*j);
     round(j===1?iron:clay,-17.935,1.42,z,2.04,2.84,.576);
     round(iron,-17.929,.47,z,2.073,.91,.634)
   }
 }
 for(let i=-1;i<=1;i++){
   const z=45.59+i*4.09;
   part(tube,soot,-18.6,.368,z,4.43,.75,4.16);
   part(tube,iron,-18.6,.727,z,4.53,.092,4.22);
   part(tube,0x634137,-18.6,.806,z,4.482,.094,4.22);
   for(let j=-4;j<=4;j++){
     const t=j*.392,u=t+4.09*i;
     const h=4.968-.054*u*u+.195*cos(3.1*j+i);
     const x=-19.17+.054*cos(j*1.8);
     pipe(x,1.1+h*.5,z+t,h,.185,j%3?iron:soot);
     pipe(x,1.53,z+t,.118,.212,brass);
     pipe(x,h+.477,z+t,.096,.209,brass);
     if(j%3===0)strip(0xffc986,x-.13,h*.56+1.016,z+t-.207,.334,h*.84,.045)
   }
   for(let k=-6;k<=6;k++){
     const a=k*.137;
     box(0x342421,-18.6+2.196*cos(a),.405,z+2.074*sin(a),.061,.505,.271,0,-a);
     if(k===0||k===4||k===-4)strip(k?honey:white,-18.6+2.238*cos(a),.367,z+2.085*sin(a),.054,.042,.081,0,-a)
   }
   // Suspended aluminium shades with a porcelain diffuser inside.
   const y=5.61-1.034*i*i;
   pipe(-17.395,5.923,z,3.31,.027,soot);
   part(cap,iron,-17.395,y,z,.957,.504,.945);
   part(tube,brass,-17.395,y-.107,z,.949,.078,.949);
   part(cap,white,-17.395,y-.179,z,.773,.142,.754,0,0,0,true)
 }
 for(const s of [-1,1]){
   box(clay,-18.7,3.83,45.59+s*7.86,1.66,7.71,3.45);
   for(let j=0;j<3;j++)pipe(-17.72,3.92,45.59+s*(6.61+.324*j),7.74,.103,brass)
 }
 block(-18.51,45.59,3.99,12.56);
 block(-18.79,45.05,2.43,18.23);
 batch();
 // The chase camera stays inside the broad plaster throat at the landing.
 arch(-4.87,45.68,crown(2.84,2.9,9.04,.64));
 for(const side of [-1,1]){
   block(-4.84,45.68+side*5.925,.59,6.15);
   const z=45.68+side*3.2;
   pipe(-4.44,2.69,z,1.64,.124,iron);
   strip(honey,-4.297,2.67,z,.045,1.06,.105);
   round(soot,-4.432,1.023,z,.16,.86,.55)
 }
 const doorway=batch();
 const walls=[],alcove=crown(2.08,2.94,2.405,.753);
 for(const side of [-1,1]){
   const z=45+side*9.35;
   block(-12.42,z,15.85,.41);
   box(clay,-12.56,4,z,16,.5+7.63,.4);
   box(iron,-12.47,.42,z-side*.23,15.91,.84,.21);
   for(const x of [-8.22,-13.02]){
     arch(x,side<0?36.44:53.26,alcove,true);
     if(side===1){
       round(leather,x,.55,52.61,4.1,1.1,1.01);
       round(leather,x,1.25,52.92,4.12,1.05,.42);
       block(x,52.76,4.23,1.11);
       box(soot,x,5.91,54.134,4.2,1.96,.14);
       for(let k=-3;k<=3;k++)strip(k===0?white:honey,x+k*.553,5.91,54.04,.463,1.64,.086);
       for(const y of [5.86,6.59])pipe(x,y,53.94,4.13,.064,iron,1);
       strip(honey,x,1.91,54.02,1.61,.081,.1)
     }else{
       for(const s of [-1,1]){
         pipe(x+s*.29,3.22,36.14,4.85,.202,iron);
         for(const y of [1.4,2.4,3.7,4.42])pipe(x+s*.29,y,36.14,.086,.239,brass)
       }
       strip(0xffd293,x,3.16,36.139,.116,2.69,.027)
     }
   }
   walls.push(batch())
 }
 // Rectangular channels where the mineral plaster meets the steel posts.
 for(const z of [40.42,50.76]){
   for(let i=0;i<6;i++)pipe(-16.913,1.63,z+i*.105,2.93,.043,brass);
   round(iron,-16.831,.37,z+.291,.13,.722,.724)
 }
 // An oval zinc counter wraps around a pair of reclaimed condenser bells.
 for(const [y,h,w,r,c] of [[.55,1.1,7.46,1.62,leather],[.2,.31,7.58,1.66,soot],[1.19,.31,7.88,1.87,iron],[1.355,.069,7.86,1.86,brass],[1.424,.087,7.87,1.86,salt]]){
   round(c,-10.5,y,37.86,w,h,r);
   for(const s of [-1,1])part(tube,c,-10.5+s*w*.487,y,37.86,r,h,r)
 }
 block(-10.5,37.86,9.27,1.83);
 pipe(-10.43,.46,38.881,7.76,.038,brass,1);
 for(let j=0;j<12;j++){
   const x=-13.87+j*.612;
   box(soot,x,.69,38.678,.064,.76,.077);
   box(brass,x,.39,38.722,.063,.091,.325)
 }
 batch();
 cellar(T,club,clayFinish.uniforms);
 const {courier,red,blue}=clayFinish.uniforms;
 return {doorway,walls,light:clayFinish.uniforms,update(x,y,z,[a,b]){
   courier.value.set(x,y,z);
   red.value.set(a.hipX??a.x,a.hp?a.floor+1:-100,a.hipZ??a.z);
   blue.value.set(b.hipX??b.x,b.hp?b.floor+1:-100,b.hipZ??b.z)
 }}
}
