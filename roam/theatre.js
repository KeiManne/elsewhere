import {stair,bottom} from './timesStreet.js';
import {boxOffice,glassZ,sillEdge,windowPitch} from './boxOffice.js';
import {finish,vertexShader,varyings} from './clubParts.js';
import {neon} from './timesLight.js';
import {movingLight} from './crossLight.js';
import {streetGloss} from './streetGloss.js';
import {shopLight} from './shopWindow.js';
import {streetPlate} from './streetPlate.js';
import {letterpress} from './ticketStock.js';
import {reliefMap} from './relief.js';
import atlas from './surfaces/theatre.webp';
import tickets from './surfaces/tickets.webp';
import metal from './surfaces/inox.webp';

const facade=neon+movingLight+streetGloss+varyings+`
 uniform vec2 entrance;
 uniform vec4 paperAt,deskHand;
 uniform vec2 ticketAxis;
 uniform float printed,brushed,issued,closed;
 uniform sampler2D stock,playbill,metal,street;
 uniform vec2 loaded;
 vec3 local(vec3 v){return vec3(-v.x,v.y,-v.z);}
 // Finite area highlight. The half-width grows as you get close to a
 // luminaire. Rougher metal spreads that light across the grain.
 float lobe(vec3 d,vec3 r,float radius,float rough){
   float k=1./max(.005,dot(d,d)),a=radius*radius*k;
   float w=a+.48*rough*rough*rough*rough;
   float b=w/(w+max(0.,2.-2.*dot(r,d*sqrt(k))));
   return b*b*a/w;
 }
 void main(){
   int kind=int(mat+.5);
   vec3 q=vec3(entrance.x,0.,entrance.y)+local(p);
   vec3 V=normalize(cameraPosition-q);
   vec3 N=normalize(n);
   float face=clamp(dot(N,local(V)),0.,1.);
   float d=length(q-cameraPosition);
   float outdoor=smoothstep(-.67,.1,p.z);
   vec3 value=bounce.x<-.5?irradiance(chart):bounce;
   vec3 light=mix(vec3(.39,.335,.295),value,lit);
   vec3 base=pigment;
   float near=1.-smoothstep(10.,29.,d);
   float rough=.48,hard=.053;
   vec3 emitted=vec3(0.);
   vec2 uv=abs(N.y)>.61?p.xz:(abs(N.x)>.65?p.zy:p.xy);
   float dx=max(fwidth(uv.x),fwidth(uv.y));
   if(kind==${finish.lamp}||kind==${finish.bulb}){
     // Only the opal face of a letter transmits light.
     float opal=kind==${finish.lamp}?1.:smoothstep(.18,.88,N.z);
     emitted=base*opal*(2.62+.54*face);
     base*=.26;
     rough=.272;hard=.10;
   }else if(kind==${finish.screen}||kind==${finish.print}||kind==${finish.lens}){
     vec2 st=paper;
     bool pair=kind==${finish.screen}&&st.x<.245&&st.y>.487&&st.y<.575;
     if(pair&&issued>.5)st+=vec2(548.,-134.)/vec2(1536.,1024.);
     vec3 ink=kind==${finish.lens}?mix(vec3(.46),texture2D(playbill,st).rgb,loaded.y):mix(vec3(.39),texture2D(stock,st).rgb,printed);
     ink*=ink;
     if(pair)ink*=1.-.983*closed;
     if(kind==${finish.screen}){
       float level=abs(p.x)<.45?1.56:.748;
       emitted=ink*level;
       base=ink*.131;
     }else if(kind==${finish.lens}){
       emitted=ink*(p.z>0.?1.04:.059);base=ink*.86;
     }else base=ink;
     rough=.347;hard=.018;
   }else if(kind==${finish.record}){
     vec2 cell=uv*149.;
     cell.x+=.5*mod(floor(cell.y),2.);
     float vent=length(fract(cell)-.5);
     float mesh=smoothstep(.27,.457,vent);
     base=vec3(.016+.21*mix(mesh,.32,smoothstep(.0009,.005,dx)));
     rough=.456;
   }else{
     bool alloy=kind==${finish.steel}||kind==${finish.brass};
     vec4 t=texture2D(metal,uv*vec2(.967,1.393))-.5;
     t*=brushed*near;
     float trace=noise(uv*vec2(12.,1.78))-.5;
     float fleck=noise(uv*vec2(34.,961.))-.5;
     float wear=(1.-smoothstep(.001,.013,dx))*fleck;
     float rain=noise(uv*vec2(97.,1.26)+.29*trace)*.56+noise(uv*vec2(14.32,3.63))*.44;
     float pits=smoothstep(.63,.83,rain)*smoothstep(.091,.367,p.z);
     float dust=(1.-smoothstep(.04,.58,p.y+trace*.122))*(.7+.37*rain);
     vec2 grainN=t.gb*(alloy?.228:.114);
     if(alloy){
       rough=kind==${finish.brass}?.29:.378;
       hard=kind==${finish.brass}?.62:.48;
       rough+=.133*trace+.103*wear+.233*t.a;
       base*=clamp(.893+1.11*t.r+.224*wear+.161*trace,.31,1.46);
       grainN.y+=.093*wear;
     }else if(kind==${finish.paint}){
       rough=.392+.159*trace;
       float scratch=smoothstep(.265,.463,t.r+.293*wear);
       base=mix(base,vec3(.354,.222,.163),scratch*.5);
       base*=1.+.47*t.r+.086*trace;
     }else if(kind==${finish.wood}){
       float vein=noise(uv*vec2(4.,123.)+.24*trace);
       base*=.64+.612*vein;
     }else{
       rough=.72;
       base*=.719+texture2D(street,uv*.86).r*.56;
     }
     base=mix(base*(1.-.241*pits),vec3(.092,.071,.067),dust*.47);
     hard*=1.-.644*dust;
     rough=clamp(rough+.199*dust-.132*pits,.119,.93);
     vec3 dent=abs(N.y)>.61?vec3(grainN.x,0.,grainN.y):(abs(N.x)>.65?vec3(0.,grainN.yx):vec3(grainN,0.));
     N=normalize(N+dent-N*dot(N,dent));
   }
   vec3 R=reflect(-V,local(N)),r=local(R);
   vec3 neonFill=splash(q,local(N));
   if(outdoor>.01)neonFill+=beams(q,local(N))*outdoor;
   vec3 shine=streetView(q,R,rough*5.4+.69)*streetReady;
   vec3 env=mix(vec3(.028,.025,.027),shine,outdoor);
   vec3 tint=mix(vec3(1.),base+.187,step(.37,hard));
   float fresnel=hard+(.842-hard)*pow(1.-face,5.);
   float bay=clamp(floor(p.x/1.31+.5),-4.,4.);
   vec3 delta=vec3(1.31*bay,2.839,.562)-p;
   float spec=lobe(delta,r,.093,rough);
   spec+=lobe(delta+vec3(1.31,0.,0.),r,.091,rough)+lobe(delta-vec3(1.31,0.,0.),r,.091,rough);
   float shade=clamp(.108+dot(light,vec3(.61,.51,.48)),.07,1.);
   vec3 c=(light+neonFill*(.101+.658*outdoor))*(base+.002);
   c+=tint*fresnel*(env*.986+vec3(4.,2.69,1.4)*spec)*(.96-.516*rough)*shade;
   if(abs(p.x)<.59&&p.y<1.067&&p.y>1.015){
     vec2 e=p.xz-paperAt.xy;
     vec2 a=max(abs(vec2(dot(e,ticketAxis),dot(e.yx,ticketAxis*vec2(1.,-1.))))-vec2(.084,.032),0.);
     vec2 finger=(e-vec2(.076,.083))*vec2(12.,9.);
     c*=1.-.674*max(paperAt.z*exp(-18546.*dot(a,a)),paperAt.w*exp(-dot(finger,finger)));
     vec2 palm=(p.xz-deskHand.xy)*vec2(13.,8.);
     vec2 keys=(p.xz-vec2(deskHand.w,-.514))*vec2(14.,11.);
     c*=1.-.58*exp(-dot(palm,palm)-3.67*deskHand.z)-.43*exp(-dot(keys,keys));
   }
   c+=emitted;
   gl_FragColor=vec4(mist(q,c),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

function panes(T,root,uniforms){
 const glass=new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms,
   vertexShader:`
     varying vec3 p;
     varying vec2 st;
     void main(){
       p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
       st=uv;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:neon+streetGloss+shopLight+`
     varying vec3 p;
     varying vec2 st;
     uniform float clock;
     // Condensation collects at the glazing bead. A few larger drops
     // gather nearby beads and leave a clean track on their way down.
     vec3 bead(vec2 uv,vec2 pitch,float size,float runoff,float wet,float aa){
       vec2 pos=uv*pitch,id=floor(pos),gap=fract(pos)-.5;
       float seed=grain(id);
       float age=fract(clock*(.058+.064*seed)+seed*31.);
       float fall=smoothstep(.51,.73,age);
       gap.x-=.56*(grain(id+23.3)-.5)+.044*sin(fall*7.+seed*99.)*runoff;
       gap.y-=mix((seed-.5)*.66,(.412-fall*.828),runoff);
       float r=size*(.4+.6*grain(id+7.))*mix(1.,smoothstep(.02,.51,age)*(1.-smoothstep(.831,1.,age)),runoff);
       vec2 t=gap*vec2(1.,pitch.x/pitch.y);
       float R=length(t);
       float f=clamp(aa*pitch.x*.58,.002,.182);
       float cap=smoothstep(.115,.29,wet*grain(id+22.)*1.84)*(1.-smoothstep(r-f,r+f,R));
       cap*=1.-smoothstep(.066,.39,aa*pitch.x);
       return vec3(t*inversesqrt(max(.001,r*r*.96)),1.)*cap;
     }
     void main(){
       vec3 v=normalize(p-cameraPosition);
       vec2 uv=p.xy;
       vec2 edge=min(st,1.-st);
       float part=min(edge.x,edge.y);
       float border=1.-smoothstep(.005,.043,part);
       float aa=max(fwidth(uv.x),fwidth(uv.y));
       float grime=(noise(uv*12.)-.5)*.42+(noise(uv*vec2(64.,1.87))-.5)*.32;
       float dust=clamp(.068+grime+border*.59,.025,.96);
       // Curved bands in the grease follow the radius of a wiping arm.
       float wipe=length((st+vec2(-.665,.315))*vec2(.966,1.));
       float rain=clamp(.41+.47*grime-.41*smoothstep(.09,.27,part)+.49*border,.015,1.);
       vec3 drop=bead(uv,vec2(54.,53.),.118,0.,rain,aa)+bead(uv,vec2(27.,4.),.092,1.,rain,aa);
       float smear=sin(wipe*424.+noise(uv*15.)*1.61)*.5+.5;
       dust+=smear*.26*(1.-smoothstep(.005,.02,aa))*smoothstep(.777,.867,wipe)*(1.-smoothstep(1.01,1.07,wipe));
       vec2 wet=vec2(sin(uv.x*4.2),cos(uv.y*4.1))*.003;
       vec3 n=normalize(vec3(wet,-1.));
       float edgeLight=pow(1.-max(0.,dot(-v,n)),4.);
       vec3 reflection=onGlass(p,v,n,vec3(.044,.067,.099),uv);
       float spec=dot(reflect(v,n),normalize(vec3(.3,1.,-.4)));
       vec3 c=reflection*.856+vec3(.046,.074,.086)+.077*splash(p,n);
       c+=vec3(.6,.46,.21)*pow(max(spec,0.),177.);
       c+=.073*dust;
       float alpha=.041+.476*edgeLight+.131*dust;
       if(drop.z>.003){
         vec3 sphere=normalize(n+vec3(drop.xy*1.62,0.));
         vec3 arc=reflect(v,sphere);
         float gleam=smoothstep(.49,.97,arc.y);
         vec3 lens=streetReady*streetView(p,arc,2.62);
         c=mix(c,.642*lens+gleam*vec3(1.219,.842,.518),min(1.,drop.z*3.));
         alpha+=.517*drop.z;
       }
       gl_FragColor=vec4(mist(p,c),min(alpha,.91));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const panes=new T.InstancedMesh(new T.PlaneGeometry(1.201,1.193),glass,9);
 const transform=new T.Matrix4();
 for(let j=-4;j<=4;j++)panes.setMatrixAt(j+4,transform.makeTranslation(j*windowPitch,1.769,glassZ));
 root.add(panes)
}

export function* theatre(T,scene,light,shops,street,api){
 const root=new T.Group(),centre=(stair.right+bottom(stair.back))*.5;
 root.position.set(centre,0,stair.back);root.rotation.y=Math.PI;
 scene.add(root);
 street.box(centre,stair.back-sillEdge*.5,11.82,sillEdge,1.19);
 shops.register(centre+5.9,stair.back-glassZ,centre-5.9,stair.back-glassZ,11.8,0,-1);
 const brushed=reliefMap(T,scene,metal),lit={value:0},printed={value:0},issued={value:0};
 const shelf=streetPlate(T,atlas,undefined,()=>lit.value=1);shelf.userData.exact=true;
 const press=streetPlate(T,tickets,undefined,()=>printed.value=1,()=>letterpress(.5));
 press.generateMipmaps=false;press.minFilter=T.LinearFilter;
 const closed={value:0};
 const uniforms={...light.shared,...shops.uniforms,metal:{value:brushed.plate},brushed:brushed.loaded,issued,closed,paperAt:{value:new T.Vector4(2,0,0,0)},
   lit,printed,atlas:{value:shelf},stock:{value:press},entrance:{value:new T.Vector2(centre,stair.back)}};
 uniforms.deskHand={value:new T.Vector4(1,1,0,1)};
 uniforms.ticketAxis={value:new T.Vector2(1,0)};
 const vertex=vertexShader.replace('p=position;',`
   vec3 q=(modelMatrix*vec4(position,1.)).xyz;
   p=vec3(entrance.x-q.x,q.y,entrance.y-q.z);`).replace('vec4(p,1.);','vec4(position,1.);');
 const material=new T.ShaderMaterial({uniforms,vertexShader:'uniform vec2 entrance;\n'+vertex,fragmentShader:facade});
 const {pieces}=yield* boxOffice(T);
 for(const {name,g} of pieces){
   const mesh=new T.Mesh(g,material);mesh.name='47th '+name;root.add(mesh)
 }
 const shade=new T.Mesh(pieces.find(m=>m.name==='roller').g,material);
 shade.position.set(2*windowPitch,1.113,0);shade.name='47th shutter';root.add(shade);
 panes(T,root,uniforms);
 for(let i=-1;i<=1;i++)
   light.source(centre+i*3.93,2.82,stair.back-.67,2.052,.506,[0,0,-1],null,[6.52,4.582,2.931]);
 light.source(centre,3.616,stair.back-.54,9.8,.852,[0,0,-1],null,[2.15,.137,.07]);
 return {root,issued,uniforms,
   shutter(drop){closed.value=drop;shade.position.y=(1-drop)*1.113}
 }
}
