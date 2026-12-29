import {entrance} from './airlock.js';
import {crest,shelter} from './terrain.js';
import {displacement} from './sandBed.js';

// Use the terrain's actual triangles for both skimming grains and footprints.
// Invert the compressed grid in sand.js, then interpolate over its diagonal.
const bed=`
  uniform sampler2D reliefMap,daylight;
  uniform float dayReady;
  uniform float time;
  uniform vec3 hero,lightAxis;
  const vec2 wind=vec2(-.38,.925);
  ${displacement}
  // Follow the sun ray down from each grain to the shadow baked on the
  // sand. A high crest of dust can still catch light above a shaded boot.
  float sunAt(vec2 p,float above){
    vec2 q=p-lightAxis.xz*max(0.,above)/max(.14,lightAxis.y);
    float known=dayReady*(1.-smoothstep(326.,349.,max(abs(q.x),abs(q.y))));
    return mix(1.,texture2D(daylight,q/704.+.5).r,known);
  }
  float ground(vec2 p){
    float lift=upheaval(p).x;
    // Undo the row shift in sand.js before looking up its height samples.
    float r=p.y-133.;
    p.x+=(.43*r+9.*sin(.042*r)+.65*sin(.15*r))*smoothstep(48.,96.,p.y)*(1.-smoothstep(216.,270.,p.y));
    vec2 a=abs(p),u=a/(142.+a*.606);
    for(int i=0;i<3;i++){
      vec2 q=235.*pow(u,vec2(1.6));
      u-=(u*(132.+q)-a)/(132.+2.6*q);
    }
    vec2 xy=clamp((1.+sign(p)*u)*float(textureSize(reliefMap,0).x-1)*.5,vec2(.001),vec2(textureSize(reliefMap,0))-1.001);
    ivec2 i=ivec2(xy);
    vec2 t=fract(xy);
    float b=texelFetch(reliefMap,i+ivec2(1,0),0).r;
    float c=texelFetch(reliefMap,i+ivec2(0,1),0).r;
    if(t.x+t.y<1.)return lift+b*t.x+c*t.y+(1.-t.x-t.y)*texelFetch(reliefMap,i,0).r;
    return lift+b*(1.-t.y)+c*(1.-t.x)+(t.x+t.y-1.)*texelFetch(reliefMap,i+ivec2(1),0).r;
  }
`;

export function spindrift(T,scene,pos,{time,hero,map,soleA,soleB,pulse,keel,windTime,lightAxis,daylight,dayReady},bedforms){
 const n=Math.sqrt(pos.count),heights=new Float32Array(pos.count),halfHeights=new Uint16Array(pos.count);
 for(let i=0;i<pos.count;i++){
   const y=pos.getY(i);heights[i]=y;halfHeights[i]=T.DataUtils.toHalfFloat(y)
 }
 const atlas=new T.DataTexture(halfHeights,n,n,T.RedFormat,T.HalfFloatType);
 atlas.needsUpdate=true;
 const uniforms={...bedforms.uniforms,keel,lightAxis,daylight,dayReady,time,hero,map,reliefMap:{value:atlas},visibility:{value:1},lee:{value:0}};
 const material=(vertexShader,fragmentShader)=>new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms,vertexShader:bed+vertexShader,
   fragmentShader:'uniform float visibility;\n'+fragmentShader
 });
 let seed=96;
 const roll=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 function mount(object){
   object.frustumCulled=false;
   scene.add(object);
   return object
 }
 const touch=!!scene.userData.touchAuto,low=!!scene.userData.lowPower,mobile=touch||low;
 // Saltation. Each grain follows a short arc with its own period, and the
 // world-space field wraps beyond the visible radius as the camera travels.
 const grainCount=low?700:touch?1400:4300;
 const cloud=new T.BufferGeometry();
 cloud.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:grainCount*3},roll),3));
 const grains=mount(new T.Points(cloud,material(`
   varying float fade;
   void main(){
     float seed=position.z;
     float phase=fract(seed*331.+time*(1.38+seed*2.6));
     vec2 p=hero.xz+mod(position.xy*30.+wind*time*(3.3+seed*3.)-hero.xz,30.)-15.;
     float gust=.54+.46*sin(p.y*.62+p.x*.14-time*2.6+.37*sin(p.x));
     float h=4.*phase*(1.-phase)*(.023+pow(seed,6.)*(.22+gust*.67));
     vec3 point=vec3(p.x,ground(p)+h+.025,p.y);
     vec4 view=modelViewMatrix*vec4(point,1.);
     float edge=1.-smoothstep(10.,15.,distance(p,hero.xz));
     fade=edge*(.12+.69*gust*gust)*smoothstep(0.,.11,h+.02)*smoothstep(.55,2.2,-view.z);
     gl_Position=projectionMatrix*view;
     gl_PointSize=clamp((5.3+seed*6.2)/max(-view.z,.1),1.,2.85);
   }`,`
   varying float fade;
   void main(){
     vec2 v=gl_PointCoord*2.-1.;
     gl_FragColor=sRGBTransferEOTF(vec4(1.,.771,.417,visibility*fade*(1.-smoothstep(.04,1.,dot(v,v)))));
     #include <colorspace_fragment>
   }`)));
 // The brushes for the skiff and the two boots share the same ring buffer.
 // Once written, marks and their plumes stay behind when the pilot turns.
 const max=mobile?96:192,winds=low?48:touch?78:178,ridgeWinds=low?16:touch?24:42;
 const impacts=new T.InstancedBufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage);
 const turns=new T.InstancedBufferAttribute(new Float32Array(max*2),2).setUsage(T.DynamicDrawUsage);
 for(let i=0;i<max;i++)impacts.setZ(i,-100);
 function sheet(cols,rows,ambient,vertex,fragment){
   const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2,cols,rows));
   g.instanceCount=ambient?winds:max;
   if(ambient)g.setAttribute('sampleSeed',new T.InstancedBufferAttribute(Float32Array.from({length:winds*4},roll),4));
   else{g.setAttribute('impact',impacts);g.setAttribute('stepDir',turns)}
   const shader=material('attribute vec4 impact,sampleSeed; attribute vec2 stepDir; varying vec2 v; varying float fade;\n'+vertex,
     'varying vec2 v; varying float fade;\n'+fragment);
   shader.side=T.DoubleSide;shader.forceSinglePass=true;
   return mount(new T.Mesh(g,shader))
 }
 const marks=sheet(4,5,false,`
   varying float skid,side,wear;
   varying vec2 lightDir;
   void main(){
     float age=time-impact.z;
     if(age>30.){gl_Position=vec4(2.,2.,2.,1.);return;}
     skid=step(1.6,abs(impact.w));side=sign(impact.w);v=position.xy;
     wear=smoothstep(0.,30.,age);
     vec2 d=stepDir,right=vec2(-d.y,d.x);
     vec2 p=impact.xy+right*v.x*mix(.148,.44,skid)+d*v.y*mix(.235,.42,skid);
     lightDir=vec2(dot(right,lightAxis.xz),dot(d,lightAxis.xz));
     float y=ground(p);
     fade=(1.-smoothstep(6.,30.,age))*(1.-smoothstep(12.,32.,distance(hero.xz,p)));
     gl_Position=projectionMatrix*viewMatrix*vec4(p.x,y+.016,p.y,1.);
   }`,`
   varying float skid,side,wear;
   varying vec2 lightDir;
   uniform sampler2D map;
   void main(){
     vec2 grain=texture2D(map,v*.21).gb-.5;
     float cut=v.x+.094*grain.x-.045*side;
     cut+=wear*(.28*grain.y-.13*side);
     float trailWidth=abs(cut);
     float drag=(1.-smoothstep(.07,.76,trailWidth))*(1.-smoothstep(.14,.94,abs(v.y)));
     float lip=1.-smoothstep(0.,.24,abs(trailWidth-.63));
     float lit=smoothstep(-.23,.31,cut*lightDir.x);
     // A compressed channel with a ragged sunward lip, scoured by wind.
     vec3 bank=mix(vec3(.53,.45,.4),vec3(1.48,1.51,1.56),lit);
     float crest=.171*lip*max(0.,1.-dot(v,v));
     vec4 trail=vec4(mix(vec3(.52,.45,.41),bank,lip),(.25*drag+crest)*(.91+grain.y*.53));
     vec2 q=v*vec2(1.57,1.39);
     q.x*=1.08+.28*exp(-32.*pow(abs(q.y+.22),2.))-.17*smoothstep(.19,.48,q.y);
     q.x+=.09*side*q.y;
     float r=length(q*vec2(1.,.96))+(.057+wear*.28)*grain.x+.047*grain.y;
     float groove=1.-smoothstep(.69,.93,r);
     float edge=smoothstep(.77,.98,r)*(1.-smoothstep(1.,1.27,r));
     float ridge=dot(q,lightDir)*.66+grain.x*.32;
     float chevron=sin(q.y*27.+abs(q.x)*3.9);
     float tread=smoothstep(.15,.84,chevron)*(1.-smoothstep(.2,.98,fwidth(q.y)*8.));
     vec3 depression=vec3(.417,.386,.365)+.22*tread-.24*ridge+.122*grain.x;
     vec3 rim=mix(vec3(.666,.59,.5),vec3(1.56,1.62,1.67),clamp(.52+ridge,0.,1.));
     vec4 printColor=vec4(mix(depression,rim,edge),.69*groove+.52*edge);
     vec4 impression=mix(printColor,trail,skid);
     gl_FragColor=vec4(mix(vec3(1.),impression.rgb,impression.a*visibility*fade),1.);
     #include <colorspace_fragment>
     // Fixed point buffers clamp source RGB before blending. Carry any
     // gain above one in alpha so the lit ridge survives on those too.
     float gain=max(0.,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))-1.);
     gl_FragColor=vec4(gl_FragColor.rgb-gain,gain);
   }`);
 // The exposed lip scatters a little more of the light already reaching
 // the ground. Under a rock it should stay in the shadow with the boot.
 marks.material.blending=T.CustomBlending;
 marks.material.blendSrc=T.DstColorFactor;
 marks.material.blendDst=T.SrcAlphaFactor;
 marks.material.blendSrcAlpha=T.ZeroFactor;
 marks.material.blendDstAlpha=T.OneFactor;
 // A toe scuffs a tight fan of grains. Hot exhaust drives a broader, faster
 // plume. Gravity and a lossy rebound bring both back onto the local slope.
 const grit=new T.InstancedBufferGeometry();
 grit.setAttribute('impact',impacts);grit.setAttribute('stepDir',turns);
 const debrisCount=low?10:touch?16:37;
 grit.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:debrisCount*3},roll),3));
 grit.instanceCount=max;
 const debris=mount(new T.Points(grit,material(`
   attribute vec4 impact;
   attribute vec2 stepDir;
   varying float fade,shine,sunlit;
   void main(){
     float drive=step(1.6,abs(impact.w));
     float age=time-impact.z;
     if(age>.83){gl_Position=vec4(2.,2.,2.,1.);return;}
     vec3 grain=fract(position+float(gl_InstanceID)*vec3(.619,.237,.426));
     float t=max(0.,age-grain.x*.037);
     float a=(grain.y-.5)*mix(4.4,1.48,drive);
     float force=abs(impact.w)*mix(1.,.68,drive);
     vec2 side=vec2(-stepDir.y,stepDir.x)*sign(impact.w);
     vec2 dir=side*(sin(a)+.63+drive*.85)-stepDir*cos(a);
     vec2 start=impact.xy+side*(.037+.061*grain.y)+stepDir*(grain.z-.5)*.23;
     float vy=(.38+grain.z*1.9)*force,bounce=vy*.204;
     float u=max(0.,t-bounce);
     vec2 end=start+dir*(.36+1.44*grain.y)*force*(1.-exp(-1.95*t))*.5+wind*t*t*.94;
     float y=ground(start)+.042+t*(vy-4.91*t);
     float bed=ground(end);
     if(y<bed||u>0.)y=bed+max(.012,u*(.21*vy-4.91*u));
     vec4 mv=modelViewMatrix*vec4(end.x,y,end.y,1.);
     gl_Position=projectionMatrix*mv;
     shine=grain.x*.8+grain.z*.2;
     sunlit=sunAt(end,y-bed);
     gl_PointSize=clamp((6.+shine*6.)/max(.1,-mv.z),1.,2.7);
     fade=(1.-smoothstep(.45*bounce,bounce+.14,t))*smoothstep(.3,1.7,-mv.z)*mix(.96,.67,drive);
   }`,`
   varying float fade,shine,sunlit;
   void main(){
     vec2 q=gl_PointCoord-.5;
     vec3 grit=mix(vec3(.467,.263,.125),vec3(1.,.837,.518),shine);
     grit*=mix(vec3(.46,.52,.66),vec3(1.),sunlit);
     gl_FragColor=sRGBTransferEOTF(vec4(grit,visibility*fade*(1.-smoothstep(.04,.25,dot(q,q)))));
     #include <colorspace_fragment>
   }`)));
 const tint=`
   uniform float lee;
   uniform sampler2D map;
   uniform float time;
   varying vec2 flow;
   varying float light,above,sunlit;
   void main(){
     float dist=dot(v,v);
     if(dist>1.)discard;
     vec2 field=texture2D(map,flow).rg;
     float cloud=field.x+.39*texture2D(map,flow*2.42+time*.024+field.y*.037).r;
     float smoke=smoothstep(.37,1.04,cloud)*(1.-smoothstep(.02,.94,dist))*smoothstep(-.02,.22,above);
     vec3 color=mix(vec3(.585,.337,.207),vec3(.943,.712,.453),light*.71+.31*cloud);
     color*=mix(vec3(.4,.47,.64),vec3(1.),sunlit);
     gl_FragColor=sRGBTransferEOTF(vec4(color,visibility*smoke*fade*(1.-lee*.84)));
     #include <colorspace_fragment>
   }`;
 const haze=`
   varying vec2 flow;
   varying float light,above,sunlit;
   void place(vec2 p,float h,float size,float seed){
     vec3 point=vec3(p.x,ground(p)+h,p.y);above=h;
     vec3 q=point-cameraPosition;
     sunlit=sunAt(p,h);
     light=pow(max(0.,dot(normalize(q),lightAxis)),3.)*(.34+.66*sunlit);
     fade*=smoothstep(1.5,4.2,length(q))*(.66+.63*light);
     flow=vec2(seed*13.-time*.043,seed*2.+time*.032)+v*vec2(size,.094);
     gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
   }`;
 const veil=sheet(mobile?4:8,mobile?1:2,true,haze+`
   void main(){
     v=position.xy;vec4 s=sampleSeed;
     // A gust spills over the ridge and disperses downwind. Anchor these
     // sheets to the lip, independent of the moving field near the pilot.
     vec2 right=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x));
     if(gl_InstanceID<${ridgeWinds}){
       float z=95.+s.x*111.+v.x*(4.+s.z*5.),r=z-133.;
       vec2 source=vec2(-(.43*r+9.*sin(.042*r)+.65*sin(.15*r)),z);
       float age=fract(s.y+time*(.132+.074*s.z));
       vec2 p=source+wind*(age*9.+v.y*.39);
       float billow=sin(3.14159*age);
       vec2 tangent=vec2(-.43-.378*cos(.042*r)-.0975*cos(.15*r),1.);
       float gust=.64+.36*sin(.44*time+.113*z);
       fade=(.23+.34*gust)*billow*(1.-smoothstep(48.,116.,distance(source,hero.xz)));
       fade*=smoothstep(.13,.53,abs(dot(right,tangent)))*smoothstep(.86,4.25,distance(p,hero.xz));
       place(p,(.42+1.69*billow*gust)*(v.y+.71),.32,s.w);
       return;
     }
     vec2 origin=hero.xz+mod(s.xy*96.+wind*time*(2.7+s.z*3.)-hero.xz,96.)-48.;
     // Keep a projected width when looking downwind. A vertical card
     // viewed edge-on reads as a bright line through the landscape.
     float width=1.6+abs(dot(wind,right))*(2.8+s.z*5.)+s.w*1.7;
     vec2 p=origin+right*(v.x*width)+wind*(v.y*.44);
     float gust=.5+.5*sin(time*1.31-dot(origin,wind)*.27+s.w*1.2);
     float height=.31+s.w*.91;
     float crest=ground(origin)-.5*(ground(origin+wind*4.)+ground(origin-wind*4.));
     fade=(.092+.35*smoothstep(-.19,.54,crest))*(.53+.47*gust)*(1.-smoothstep(34.,47.,distance(origin,hero.xz)));
     place(p,height*(v.y+.56),width*.058,s.w);
   }`,tint);
 const plumes=sheet(3,1,false,haze+`
   uniform vec3 keel;
   void main(){
     float t=time-impact.z;
     if(t>1.34){gl_Position=vec4(2.,2.,2.,1.);return;}
     v=position.xy;float drive=step(1.5,abs(impact.w)),a=t*mix(1.55,.75,drive);
     float seed=fract(float(gl_InstanceID)*.618034);
     vec2 side=vec2(-stepDir.y,stepDir.x);
     vec2 p=impact.xy+t*(wind*(.81+seed+1.53*t)+side*sign(impact.w)*drive*(1.19+seed));
     vec2 right=vec2(viewMatrix[0].x,viewMatrix[2].x);
     float size=mix(.24,.294,drive)*abs(impact.w)*(.73+seed*.46+1.94*a);
     p+=right*v.x*size+stepDir*(v.x*(seed-.5)*.62+v.y*.27);
     fade=(1.-smoothstep(.09,1.,a))*mix(.89,.34,drive)*min(1.19,.37+.35*abs(impact.w));
     // The fans go silent on dismount. Keep the wake downwind, but let
     // the suspended grains next to the boots drop out of the sightline.
     float settle=drive*(1.-keel.z)*(1.-smoothstep(.7,4.,distance(hero.xz,p)));
     fade*=mix(1.,smoothstep(0.,.09,a),drive)*(1.-.956*settle);
     place(p,size*(v.y+.38+.49*a),.139,seed);
   }`,tint);
 // Solve the same terrain grid as ground() for the traveller's foot rig.
 function grid(value){
   const a=Math.abs(value);
   let u=a/(142+a*.606);
   for(let i=0;i<3;i++){
     const q=235*u**1.6;u-=(u*(132+q)-a)/(132+2.6*q)
   }
   return T.MathUtils.clamp((1+Math.sign(value)*u)*(n-1)*.5,.001,n-1.001)
 }
 function surfaceY(x,z){
   const shift=crest(z)*T.MathUtils.smoothstep(z,48,96)*(1-T.MathUtils.smoothstep(z,216,270));
   const u=grid(x+shift),v=grid(z),i=Math.floor(u)+n*Math.floor(v);
   const dx=u%1,dz=v%1;
   const lift=bedforms.lift(x,z);
   if(dx+dz<1)return lift+heights[i]*(1-dx-dz)+heights[i+1]*dx+heights[i+n]*dz;
   return lift+heights[i+1]*(1-dz)+heights[i+n]*(1-dx)+heights[i+n+1]*(dx+dz-1)
 }
 let last=null,index=0,step=0;
 const ductSides=[-1,1],ductBacks=[-.41,0,.41],sprayBacks=[-.65,-.15,.35,.78];
 function mark(x,z,power,ux,uz,stamp){
   impacts.setXYZW(index,x,z,stamp,power);
   turns.setXY(index,ux,uz);index=(index+1)%max;
   impacts.needsUpdate=turns.needsUpdate=true
 }
 function press(x,z,t,strength,dirX,dirZ){
   pulse.value.set(x,z,t,strength);
   // An engine landing throws sand outward from both ducts, including
   // at a standstill. Moving landings sweep a directional plume behind the hull.
   if(!keel.value.z)return;
   const moving=dirX!=null&&dirZ!=null;
   const ux=moving?dirX:keel.value.x,uz=moving?dirZ:keel.value.y;
   const offsets=moving?sprayBacks:ductBacks;
   const spread=moving?.76:.67;
   for(let s=0;s<2;s++){
     const side=ductSides[s];
     for(let b=0;b<offsets.length;b++){
       const back=offsets[b];
       mark(x+back*ux-side*spread*uz,z+back*uz+side*spread*ux,side*(2.15+strength*(moving?1.08:.89)),ux,uz,t)
     }
   }
 }
 function drift(dt,t,p,ride,reduced,contacts){
   const above=p.y-surfaceY(p.x,p.z);
   windTime.value=reduced?0:t;
   if(reduced)pulse.value.w=0;
   uniforms.lee.value=shelter(p.x,p.z);
   uniforms.visibility.value=1-T.MathUtils.smoothstep(above,2,10);
   const near=above<10;
   const ps=scene.userData.perf?.particleScale??1;
   cloud.setDrawRange(0,Math.max(80,Math.round(grainCount*ps)));
   veil.geometry.instanceCount=Math.max(12,Math.round(winds*ps));
   grit.instanceCount=Math.max(24,Math.round(max*ps));
   grains.visible=veil.visible=plumes.visible=debris.visible=near&&!reduced;
   marks.visible=near;
   if(!last)last=p.clone();
   const dx=p.x-last.x,dz=p.z-last.z,d=Math.hypot(dx,dz);
   keel.value.z=ride?1:0;
   soleA.value.x=soleB.value.x=1000;
   if(contacts&&!ride){
     for(let i=0;i<contacts.length;i++){
       const c=contacts[i];
       if(c.rock)continue;
       if(c.impact&&!entrance(c.x,c.z))mark(c.x,c.z,c.side*c.weight,c.ux,c.uz,t);
       const foot=c.side>0?soleA:soleB;
       if(c.plant)foot.value.set(c.x,c.z,c.ux,c.uz)
     }
   }
   if(ride&&above<.15&&d>.001&&d<=dt*32){
     const ux=dx/d,uz=dz/d;
     const yaw=keel.value.x*uz-keel.value.y*ux;
     const slip=Math.max(-1,Math.min(1,yaw*.44/dt));
     keel.value.set(ux,uz,1);
     const power=1.68+.70*Math.min(1,d/(dt*26));
     for(step+=d;step>=.31;){
       step-=.31;
       for(let s=0;s<2;s++){
         const side=ductSides[s];
         const wide=side*.69-slip*.092;
         const load=Math.max(1.64,power-side*slip*.59);
         mark(p.x-step*ux-wide*uz,p.z-step*uz+wide*ux,side*load,ux,uz,t-dt*step/d)
       }
     }
   }else step=0;
   last.copy(p)
 }
 drift.surfaceY=surfaceY;
 drift.press=press;
 return drift
}
