import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {mirrorFrame} from './reflectPlane.js';
import {stairRoom} from './stairRoom.js';
import {pendant} from './pendant.js';
import {nightWindows} from './nightWindows.js';
import {droidKit} from './linerDroids.js';
import landing from './surfaces/landing.webp';
import {soundRoom} from './soundRoom.js';
import {finish,varyings,vertexShader} from './clubParts.js';
import {streetPlate,fetchPlates} from './streetPlate.js';
import {reliefMap} from './relief.js';
import {glossGLSL} from './roomLight.js';
import session from './surfaces/session.webp';
import print from './surfaces/press.webp';
import lighting from './surfaces/last-call.webp';
import hide from './surfaces/hide.webp';
import wood from './surfaces/marquetry.webp';
import top from './surfaces/oiled.webp';
import street from './surfaces/rain-street.webp';
import crystal from './surfaces/cut-glass.webp';

import twill from './surfaces/twill.webp';

export function bookRoom(){
 // The player sees the shelf, lamps and windows as the door opens.
 const entrance=fetchPlates([lighting,print,street,wood]);
 fetchPlates([top,hide,session,crystal,landing,twill]);
 return entrance
}

// The sheen and the wood beneath it must sample the same grain at the same
// point, even when the reflected scene is rendered at a lower resolution.
const lacquer=`
 uniform sampler2D oiled;
 uniform float counterReady,rightHand;
 vec4 timber(vec2 pos){
   vec2 xy=pos/vec2(1.76,1.049);
   xy.x+=.024*sin(11.*xy.y);
   vec4 t=texture2D(oiled,xy)-.5;
   vec4 small=texture2D(oiled,xy*vec2(2.34,3.07)+.413)-.5;
   return (t+.28*small)*counterReady;
 }
 float contact(vec2 delta,vec2 width){
   vec2 q=delta/width;
   return exp(-dot(q,q));
 }
 float palms(vec2 point){
   vec2 span=vec2(.058,.116);
   return max(contact(point-vec2(-3.79,-.366),span),rightHand*contact(point-vec2(-3.414,-.378),span));
 }
 float ringMark(vec2 pos,vec2 centre){
   vec2 t=pos-centre;
   float gap=abs(length(t)-.0665);
   return (1.-smoothstep(.0008,.0035+fwidth(gap),gap))*smoothstep(-.03,.05,t.x-t.y);
 }
 float wear(vec2 pos,vec4 grain){
   float edge=abs(pos.y+.36)+grain.r*.018;
   float patina=(1.-smoothstep(.045,.25,edge))*(.32+.21*cos(7.*pos.x));
   float water=ringMark(pos,vec2(-2.901,-.588))+ringMark(pos,vec2(-3.013,-.683))+ringMark(pos,vec2(-2.08,-.424));
   return clamp(.21+patina+.19*water+grain.a*.49,.05,.94);
 }
`;

const fragmentShader=varyings+glossGLSL+lacquer+pendant+`
 uniform sampler2D veneer,leather,press,records,photos;
 uniform float veneerReady,hideReady,printed,exposed;
 uniform vec4 mechanism;
 const vec3 honey=vec3(1.,.621,.294);
 const vec3 windowBlue=vec3(.267,.594,1.);
 float spec(vec3 ray,vec3 source,float radius,float rough){
   vec3 at=source-p;
   float d2=max(.018,dot(at,at));
   float width=radius*radius/d2+.46*rough*rough*rough*rough;
   float theta=1.-min(1.,dot(ray,at*inversesqrt(d2)));
   float lobe=width/(width+theta*2.);
   return lobe*lobe*radius*radius/(width*d2);
 }
 vec3 lights(vec3 ray,float rough){
   if(p.z>3.71){
     float landing=spec(ray,vec3(-4.404,2.49,4.26),.144,rough)
        +spec(ray,vec3(-5.12,1.012,7.104),.143,rough)
        +spec(ray,vec3(-2.91,1.012,7.104),.143,rough);
     return 3.6*honey*landing+windowBlue*1.8*spec(ray,vec3(-4.,.14,8.53),1.24,rough);
   }
   float lamp=spec(ray,vec3(-3.48,2.642,-.74),.201,rough)
              +spec(ray,vec3(-2.33,2.861,-.74),.206,rough)
              +spec(ray,vec3(-3.17,2.642,1.68),.22,rough)
              +spec(ray,vec3(-3.922,1.461,-.92),.154,rough)
              +spec(ray,vec3(2.793,1.136,-1.063),.156,rough)
              +spec(ray,vec3(2.793,1.136,1.627),.156,rough);
   float blue=spec(ray,vec3(2.24,2.11,-3.87),.765,rough)
             +spec(ray,vec3(4.17,2.,-1.51),.793,rough);
   return 4.2*honey*lamp+1.08*windowBlue*blue;
 }
 // The period is in metres, and fades before the weave goes subpixel.
 float stripe(float x,float frequency){
   float k=x*frequency;
   return cos(6.283185*k)*(1.-smoothstep(.15,.68,fwidth(k)));
 }
 vec3 tint(vec3 colour){
   return colour/(1.+max(0.,max(colour.x,max(colour.y,colour.z))-3.)*.26);
 }
 void main(){
   vec3 N=normalize(n),V=normalize(cameraPosition-p);
   vec3 base=pigment;
   int type=int(mat+.5);
   vec3 light=bounce.x<0.?irradiance(chart):bounce;
   if(lit<.5){
     vec3 l=vec3(-2.33,2.861,-.74)-p;
     vec3 w=vec3(3.13,2.,-3.43)-p;
     light=vec3(.218,.141,.107)+2.*honey*max(0.,dot(N,normalize(l)))/(1.+.23*dot(l,l))
          +windowBlue*max(0.,dot(N,normalize(w)))/(1.+.21*dot(w,w));
   }
   // The cool glass and the stage give the room two different shadow colours.
   vec3 L=light*vec3(.529,.622,.722)+vec3(.029,.025,.027);
   float windowLight=smoothstep(-3.5,2.7,p.x);
   L+=vec3(.004,.026,.057)*windowLight*(.33+.67*max(0.,dot(N,normalize(vec3(3.,2.,-3.45)-p))));
   L+=vec3(.38,.191,.102)*exp(-length((p-vec3(-2.,1.75,-2.744))*vec3(.63,1.65,1.3)))*max(0.,N.z);
   float rough=.59,mirror=.033,metal=0.;
   vec3 glow=vec3(0.);
   vec3 an=abs(N);
   vec2 planar=an.y>.61?p.xz:(an.x>an.z?p.zy:p.xy);
   vec3 U=an.y<.61&&an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.);
   vec3 W=an.y>.61?vec3(0.,0.,1.):vec3(0.,1.,0.);
   vec3 bump=vec3(0.);
   if(type==${finish.wood}||type==${finish.bar}){
     bool plank=an.y>.61&&p.y<.01;
     bool counter=type==${finish.bar};
     bool longGrain=an.y>.61||abs(p.y-1.033)<.06||p.y>3.3;
     vec2 s=longGrain?planar.yx:planar;
     if(!longGrain)s.y+=.17*sin(dot(N,p)*7.);
     if(plank){
       s=vec2(p.z,p.x+.309*floor((p.z+3.437)/.174));
       // Average the 2 mm joints over a pixel as the boards recede.
       vec2 edge=.5-abs(paper-.5),w=max(fwidth(paper),vec2(.00001));
       vec2 gap=clamp((vec2(.000684,.0068)-edge)/w+.5,0.,1.)*min(vec2(1.),vec2(.00137,.0136)/w);
       base*=1.-.635*max(gap.x,gap.y);
     }
     vec4 t=counter?timber(p.xz):(texture2D(veneer,s*vec2(1.21,.65))-.5)*veneerReady;
     float contrast=counter?1.76:1.31;
     base*=clamp(1.+contrast*t.r*vec3(.78,1.,1.31),.24,1.95);
     float elbow=counter?wear(p.xz,t):0.;
     if(counter)base*=vec3(.425,.486,.493)+vec3(.27,.28,.22)*elbow;
     bump=(!counter&&longGrain?W*t.g+U*t.b:U*t.g+W*t.b)*(counter?.176:.34);
     rough=counter?.237+.31*elbow:.351+.249*t.a;
     mirror=counter?.017:(plank?.055:.028);
   }else if(type==${finish.leather}||type==${finish.plaster}||type==${finish.cloth}){
     vec4 pores=(texture2D(leather,planar*(type==${finish.leather}?2.44:1.5))-.5)*hideReady;
     base*=1.+.77*pores.r;
     bump=(U*pores.g+W*pores.b)*.68;
     if(type==${finish.leather}){
       rough=.421+.39*pores.a;mirror=.049;
       if(p.x>3.59&&p.y>.54&&p.y<1.47){
         float wear=smoothstep(.0,.1,3.76-p.x)*(.55+.43*cos(5.2*(p.y-.81)));
         rough+=.071-.106*wear;
         base*=vec3(.884,.914,.945)+vec3(.345,.182,.092)*wear;
       }
     }else{
       if(type==${finish.cloth}){
       base*=1.+.16*stripe(planar.x,275.)+.11*stripe(planar.y,267.);
       if(p.z>3.92&&N.y>.9){
         float lane=abs(p.x+4.014);
         vec2 vine=abs(fract(vec2(lane,p.z)*vec2(6.,8.2)+.5)-.5);
         float petal=1.-smoothstep(.22,.264,vine.x+vine.y);
         base=mix(base,vec3(.326,.087,.042),.39*petal+.49*exp(-lane*lane*6.));
       }
     }
       rough=.84;mirror=.008;
     }
   }else if(type==${finish.brass}||type==${finish.steel}||type==${finish.copper}){
     vec4 scratches=(texture2D(veneer,vec2(planar.y*3.27,planar.x*.96))-.5)*veneerReady;
     rough=.257+.282*scratches.a;
     base*=1.+.263*scratches.r;
     bump=(U*scratches.b+W*scratches.g)*.143;
     metal=.813;mirror=.453;
   }else if(type==${finish.bottle}||type==${finish.shine}||type==${finish.porcelain}){
     mirror=type==${finish.porcelain}?.061:.119;
     rough=type==${finish.porcelain}?.231:.113;
     if(type==${finish.bottle}){
       // Light transmitted through the shoulders and heel of tinted glass.
       float v=paper.y;
       float shoulder=exp(-abs(v-.637)*16.)+.71*exp(-abs(v-.24)*14.);
       glow+=pigment*(.086+1.93*shoulder)*(.17+.83*max(0.,N.x));
       base*=.5;
     }
   }else if(type==${finish.print}||type==${finish.screen}){
     base*=mix(vec3(.635,.59,.49),texture2D(press,paper).rgb,printed);
     if(type==${finish.screen})glow=base*1.89;
     if(abs(p.y-1.0788)<.0001){
       // Compressed paper fibres and the stain from the last round.
       vec2 st=p.xz-vec2(-3.131,-.462);
       vec4 pulp=texture2D(veneer,st*vec2(5.8,10.17)+.5);
       float edge=length(st)+.0015*(pulp.r-.39);
       float ring=exp(-abs(edge-.072)*425.);
       base*=.816+.404*pulp.r;
       base*=1.-vec3(.097,.189,.282)*ring*(.54+.41*sin(192.*st.x));
     }
     if(p.x< -4.09){
       base*=mix(.51,.9,smoothstep(-4.23,-4.18,p.x));
       glow+=base*.197;
     }
     if(p.y<.92&&p.z< -2.46)glow+=base*.46;
     mirror=.013;
   }else if(type==${finish.lens}){
     base*=mix(vec3(.18),texture2D(photos,paper).rgb,exposed);
     glow+=base*.226;
     mirror=.037;rough=.282;
   }else if(type==${finish.sleeve}){
     base*=texture2D(records,paper).rgb;
     mirror=.015;
   }else if(type==${finish.lamp}||type==${finish.bulb}){
     bool lantern=p.y>2.33&&p.x> -4.&&p.z<2.38;
     float falloff=max(0.,dot(N,V));
     glow=pigment*(.6+.31*falloff);
     if(lantern){
       // Rice paper stretched over bamboo. The light does not reach the
       // sockets at the top and bottom as strongly as the centre.
       float hoop=abs(fract(paper.y*30.+.52)-.5);
       float rib=abs(fract(paper.x*12.)-.5);
       float gradient=sin(3.14159*paper.y);
       float shade=1.-.31*(1.-smoothstep(.012,.135,hoop))-.113*(1.-smoothstep(.009,.082,rib));
       float fibre=texture2D(veneer,paper*vec2(2.7,.4)).r;
       glow=vec3(1.,.59,.268)*(.33+1.29*pow(max(.0,gradient),.82))*(.72+.21*falloff)*shade*(.913+.16*fibre);
     }
     if(type==${finish.bulb}){
       float u=paper.y;
       glow=mix(vec3(2.79,1.929,.904),vec3(.673,.408,.172),smoothstep(.18,.89,u))*(.471+.536*falloff);
       glow+=vec3(.15,.135,.124)*smoothstep(.48,.69,u);
     }
     base*=.021;mirror=.014;
   }else if(type==${finish.record}){
     vec2 groove=p.xz-(p.z>0.?vec2(.341,3.224):vec2(-1.423,-.76));
     float cut=length(groove);
     bump=vec3(groove.x,0.,groove.y)*(.168*stripe(cut,452.)+.13*stripe(cut,48.));
     rough=.199;mirror=.129;
     float highlight=abs(dot(normalize(groove+vec2(.00001)),normalize(V.xz)));
     glow=vec3(.19,.143,.117)*pow(highlight,16.)*(.86+.14*stripe(cut,590.));
     if(p.z<0.){
       float phi=atan(groove.y,groove.x+.00001)-mechanism.x;
       float swirl=pow(max(0.,cos(phi*3.+cut*7.)),23.);
       float gap=1.-smoothstep(.0007,.0026,min(abs(cut-.226),abs(cut-.299)));
       float rub=.5+.5*sin(phi*4.+.8*sin(phi*9.)+cut*14.);
       glow*=1.-.43*gap-.23*swirl;
       rough+=.086*rub-.12*gap;
       mirror+=.077*swirl+.071*gap;
     }
   }
   N=normalize(N+bump-N*dot(bump,N));
   vec3 R=reflect(-V,N);
   float F=pow(1.-max(0.,dot(N,V)),5.);
   vec3 image=roomReflection(p,R,rough)*.691+lights(R,rough);
   float grazing=mix(mirror,.61,F*(1.-rough*.73));
   vec3 surface=base*L*(1.-metal*.79);
   vec3 sheen=image*mix(vec3(1.),base*1.49,metal)*grazing;
   float occlusion=smoothstep(.001,.099,dot(light,vec3(.65,.27,.08)));
   sheen*=.26+.74*occlusion;
   // The four regulars never change seats. Their fingertips, shoes and
   // mic base need a much tighter falloff than the baked room can resolve.
   float shade=0.;
   if(N.y>.86){
     if(type==${finish.bar})shade=.84*palms(p.xz);
     if(abs(p.y-.738)<.0004&&p.x>2.)shade=.83*max(
       contact(p.xz-vec2(2.998,-.996),vec2(.12,.059)),contact(p.xz-vec2(2.998,-.682),vec2(.12,.059)));
     if(abs(p.y-.5375)<.0004&&p.x>3.15){
       vec2 seat=vec2(.287,.227);
       shade=.85*max(contact(p.xz-vec2(3.414,-1.297),seat),contact(p.xz-vec2(3.424,-.467),seat));
     }
     if(abs(p.y-.9455)<.0006&&p.z< -2.31){
       vec2 shoe=vec2(.182,.092);
       shade=.92*max(contact(p.xz-vec2(-1.98,-2.946),shoe),contact(p.xz-vec2(-2.30,-2.55),shoe));
       shade=max(shade,.83*contact(p.xz-vec2(-1.304,-2.492),vec2(.139)));
     }
     if(p.y<.01&&p.x>2.74&&p.z<0.){
       vec2 feet=vec2(.186,.094);
       shade=.81*max(max(contact(p.xz-vec2(3.134,-1.061),feet),contact(p.xz-vec2(3.062,-1.26),feet)),
                     max(contact(p.xz-vec2(3.04,-.435),feet),contact(p.xz-vec2(3.108,-.633),feet)));
     }
   }
   if(p.y>.71&&p.y<1.14&&p.x< -2.04&&p.z<-.21&&p.z> -1.47){
     float hand=cover(p,N);
     surface*=1.-vec3(.59,.56,.48)*hand;
     sheen*=1.-.387*hand;
   }
   if(p.y>1.219&&p.y<1.31&&p.x<-.698&&p.x> -1.914&&p.z<-.333&&p.z> -1.17){
     vec2 bridge=p.xz-vec2(-.869,-.99);
     vec2 head=mechanism.yz-vec2(-.869,-.99);
     vec2 line=bridge-head*clamp(dot(bridge,head)/.293,0.,1.);
     vec2 delta=p.xz-mechanism.yz;
     shade=max(shade,.73*exp(-821.*dot(delta,delta))+.282*exp(-923.*dot(line,line)));
     vec2 switchAt=p.xz-vec2(-1.786,-.447);
     shade=max(shade,.78*mechanism.w*exp(-162.*dot(switchAt,switchAt)));
   }
   gl_FragColor=vec4(tint((surface+sheen)*(1.-min(.94,shade))+glow),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;

// A wet line is visible at a grazing angle. A rough patch scatters the
// reflection over a wider cone. The reflection uses the actual moving
// bartender and the glass, including the changing level during a pour.
function frenchPolish(T,scene,counter){
 const compact=scene.userData.touchAuto||scene.userData.lowPower;
 const panel=new Reflector(new T.PlaneGeometry(4.20,1.08),{
   textureWidth:compact?384:576,textureHeight:compact?224:336,multisample:0,clipBias:.00003,
   shader:{
     uniforms:{tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},strength:{value:0}},
     vertexShader:`
       uniform mat4 textureMatrix;
       varying vec4 tap;
       varying vec3 point;
       void main(){
         vec4 local=vec4(position,1.);
         tap=textureMatrix*local;
         point=(modelMatrix*local).xyz;
         gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
       }
     `,
     fragmentShader:lacquer+`
       uniform float strength;
       uniform sampler2D tDiffuse;
       varying vec4 tap;
       varying vec3 point;
       void main(){
         if(strength==0.||tap.w<=0.)discard;
         vec3 V=normalize(cameraPosition-point);
         vec2 spot=point.xz;
         vec4 grain=timber(spot);
         float scuff=wear(spot,grain);
         float grazing=pow(clamp(1.-V.y,0.,1.),4.);
         vec2 slope=(mat3(viewMatrix)*vec3(grain.g,0.,grain.b)).xy;
         vec2 uv=tap.xy/tap.w+slope*(.012+.025*scuff);
         if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))discard;
         float lod=.43+2.26*scuff+.36*grazing;
         vec2 delta=vec2(.00074,.0033+.014*scuff);
         vec3 colour=textureLod(tDiffuse,uv,lod).rgb*.5;
         colour+=.25*(textureLod(tDiffuse,uv+delta,lod).rgb+textureLod(tDiffuse,uv-delta,lod).rgb);
         float opacity=(.238+.45*grazing)*(1.-.84*scuff);
         gl_FragColor=vec4(colour*vec3(1.,.84,.67),opacity*strength*(1.-.9*palms(spot)));
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }
     `
   }
 });
 const pass=panel.onBeforeRender,u=panel.material.uniforms,target=panel.getRenderTarget();
 if(compact){target.texture.format=T.RGBFormat;target.texture.internalFormat='R11F_G11F_B10F'}
 const pace=mirrorFrame(T,15,1.08);
 let hasFrame=false;
 u.oiled={value:counter.plate};u.counterReady=counter.loaded;
 u.rightHand=scene.userData.rightHand;
 target.texture.generateMipmaps=true;target.texture.minFilter=T.LinearMipmapLinearFilter;
 panel.material.transparent=true;panel.material.depthWrite=false;
 panel.position.set(-2.56,1.0754,-.814);panel.rotation.x=-Math.PI/2;
 panel.renderOrder=-3;
 panel.onBeforeRender=function(renderer,area,eye){
   u.strength.value=0;
   const active=renderer.getRenderTarget();
   if(!renderer.autoClear||active&&active!==area.userData.mainView||area.userData.lowPower||eye.position.y<=1.076)return;
   if(!renderer.extensions.has('EXT_color_buffer_float')){
     target.texture.format=T.RGBAFormat;target.texture.internalFormat=null;target.texture.type=T.UnsignedByteType
   }
   const scale=area.userData.perf?.reflectionScale??1;
   const paced=area.userData.touchAuto||scale<1;
   const view=paced?(hasFrame&&area.userData.shadowUpdated?null:pace(eye,performance.now()*.001,0,scale)):eye;
   if(view){
     const update=area.matrixWorldAutoUpdate;
     area.matrixWorldAutoUpdate=false;
     try{pass.call(this,renderer,area,view);hasFrame=true}
     finally{area.matrixWorldAutoUpdate=update}
   }
   u.strength.value=1
 };
 scene.add(panel)
}

// The arm is animated by the player shared with the standalone jazz room.
// Keep the contact point at y = 1.295 on the outside groove.
function tonearm(T,scene,pivot){
 const silver=0xded6c7,black=0x201e1c;
 const finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.52,roughness:.24});
 finish.userData.polish=true;
 const {part,disc,peg,side,round,box,mount}=droidKit(T,null,finish);
 peg(black,-.869,1.361,-.99,.05,.017);
 peg(silver,-.905,1.277,-.65,.018,.101);
 side(black,-.884,1.362,-.65,.021,.095);
 peg(black,-.905,1.339,-.65,.015,.062);
 peg(black,-.845,1.363,-.65,.01,.04);
 mount(scene);
 disc(black,0,0,-.076,.026,.137);
 for(let k=0;k<8;k++)disc(k===2?black:silver,0,0,-.073-.009*k,.091-(k===2?.003:0),.0085);
 disc(black,0,0,-.142,.072,.013);
 disc(silver,0,0,-.15,.022,.005);
 disc(black,0,0,0,.056,.086);
 side(silver,0,0,0,.025,.072);
 for(const s of [-1,1])side(black,s*.037,0,0,.014,.004);
 const stem=new T.CatmullRomCurve3([[0,.021],[0,.132],[-.026,.241],[.016,.333],[.028,.399],[.014,.48]].map(([x,z])=>new T.Vector3(x,0,z)));
 part(new T.TubeGeometry(stem,34,.0098,14,false),silver,0,0,0,1,1,1);
 for(const z of [.442,.451,.458])disc(black,.019,0,z,.029,.007);
 round(black,.007,0,.512,.051,.019,.11,0,-.213);
 round(0xb38854,.001,-.017,.531,.031,.022,.054,0,-.213);
 round(black,0,-.037,.535,.028,.019,.041);
 peg(silver,0,-.057,.546,.003,.026);
 for(const s of [-1,1])peg(silver,.005+.013*s,.009,.518,.009,.007);
 box(silver,.048,.013,.532,.057,.004,.018,0,-.18,.38);
 mount(pivot)
}

export function* listeningRoom(T,scene,records,arm,glow){
 const compact=!!(scene.userData.touchAuto||scene.userData.lowPower);
 const plateCap=compact?512*512:undefined;
 // Cap tiled surface maps on touch/low-power tiers to keep Chiefs' single-room
 // VRAM footprint lean without introducing softness on counter grain or prints.
 function roomRelief(url){
   if(!compact)return reliefMap(T,scene,url);
   const loaded={value:0},plate=new T.Texture();
   plate.wrapS=plate.wrapT=T.RepeatWrapping;plate.anisotropy=4;
   if(typeof url==='string'&&url&&typeof document!=='undefined'){
     streetPlate(T,url,plate,()=>{loaded.value=1},undefined,plateCap)
   }
   return {plate,loaded}
 }
 const counter=roomRelief(top);
 const walnut=roomRelief(wood),leather=reliefMap(T,scene,hide);
 const lit={value:0},printed={value:0},exposed={value:0};
 const photos=streetPlate(T,session,new T.Texture(),()=>{exposed.value=1},undefined,plateCap);
 photos.colorSpace=T.SRGBColorSpace;photos.anisotropy=4;
 const atlasTex=new T.Texture();
 if(!compact)atlasTex.userData.exact=true;
 const atlas=streetPlate(T,lighting,atlasTex,()=>{lit.value=1},undefined,compact?832*592:undefined);
 atlas.generateMipmaps=false;atlas.minFilter=atlas.magFilter=T.LinearFilter;
 const press=streetPlate(T,print,new T.Texture(),()=>{printed.value=1},undefined,plateCap);
 press.colorSpace=T.SRGBColorSpace;press.anisotropy=compact?4:8;
 const {pieces}=yield* soundRoom(T);
 scene.userData.rightHand={value:1};
 arm.userData.mechanism={value:new T.Vector4(0,-.889,-.446,0)};
 const material=new T.ShaderMaterial({
   vertexShader,fragmentShader,lights:true,uniforms:{
     ...T.UniformsUtils.clone(T.UniformsLib.lights),
     atlas:{value:atlas},lit,mechanism:arm.userData.mechanism,photos:{value:photos},exposed,press:{value:press},printed,records:{value:records},
     oiled:{value:counter.plate},counterReady:counter.loaded,rightHand:scene.userData.rightHand,
     veneer:{value:walnut.plate},veneerReady:walnut.loaded,
     leather:{value:leather.plate},hideReady:leather.loaded
   }
 });
 material.userData.finish='listeningRoom';
 for(const {g,name} of pieces){
   const part=new T.Mesh(g,material);part.name='Chiefs '+name;
   scene.add(part)
 }
 yield;
 const ready={value:0};
 const stairTex=new T.Texture();
 if(!compact)stairTex.userData.exact=true;
 const stairAtlas=streetPlate(T,landing,stairTex,()=>{ready.value=1},undefined,compact?480*384:undefined);
 stairAtlas.generateMipmaps=false;stairAtlas.minFilter=stairAtlas.magFilter=T.LinearFilter;
 const flight=new T.ShaderMaterial({vertexShader,fragmentShader,lights:true,uniforms:{
   ...material.uniforms,atlas:{value:stairAtlas},lit:ready
 }});
 flight.userData.finish='listeningRoom';
 const [{g}]=stairRoom(T).pieces;
 // Put both the reflected image and the boarding in world coordinates.
 g.rotateY(Math.PI);g.translate(-4.014,0,3.71);
 const steps=new T.Mesh(g,flight);steps.name='Chiefs stairs';scene.add(steps);
 tonearm(T,scene,arm);
 frenchPolish(T,scene,counter);
 for(const [x,y,z] of [[-3.48,2.642,-.74],[-2.33,2.861,-.74],[-3.17,2.642,1.68]])glow(x,y,z,2.46,0xffab61,.113);
 glow(-1.988,2.105,-2.982,2.775,0xff8a43,.116);
 yield;
 return nightWindows(T,scene)
}
