import letters from './fastlaneMark.json' with {type:'json'};
import {ferryAd} from './ferryAd.js';
import covers from './surfaces/covers.webp';
import playbill from './surfaces/playbill.webp';
import {streetPlate} from './streetPlate.js';
import {panels} from './timesStreet.js';

const {hypot,sin,cos,PI}=Math;
// Type is separate from the pictures. That lets the photographer keep the
// crop while the same campaign runs on an upright, a clock and a wrap.
const campaigns=[
 ['WALLACE','NEW YORK     PARIS'],['AMBRE','EAU DE PARFUM'],['JACK RAY','ONE NIGHT ONLY'],['AIR CLUB','THE HIGH DESERT'],
 ['BYRNE','SPRING'],['IRIS','Nº 09'],['STRIDE','RUN CLUB'],['Good day','THE WEEKEND EDITION'],
 ['ARCADIA','THE MUSICAL'],['Cherry','ICE COLD'],['ARRAKIS','BEFORE THE WIND'],['South Beach','GTA 5.5'],
 ['OAKLEY ST.','STUDIO COLLECTION'],['GTR 09','ALL ELECTRIC'],['SLICE','OPEN LATE'],['NIGHT MAIL','FROM HERE TO ALBA'],
 ['YOKO','OUTERWEAR'],['HIGH KICKS','ON BROADWAY'],['HUSH','STEREO'],['CHIEFS','LIVE FROM THE PIER'],
 ['FASTLANE','SYDNEY   •   NEW YORK'],['MARIO KART','HARBOUR RUN'],['Elsewhere','AFTER MIDNIGHT'],['VOLGA','HOTEL     •     GTA 5.5'],
 ['MIDTOWN','44TH STREET'],['TICKETS','BROADWAY'],['POST','ARRAKIS POST'],['LUCKY’S','AUTO SERVICE'],
 ['Afterglow','LATE NIGHT SHOPPING'],['TONIGHT','THEATRE DISTRICT'],['SEVENTH','AVENUE'],['LATE EDITION','WEEKDAYS AT 11']
];
function type(T){
 const c=document.createElement('canvas'),ctx=c.getContext('2d');
 c.width=1536;c.height=704;
 ctx.fillStyle='black';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='white';
 ctx.textBaseline='middle';ctx.textAlign='center';
 for(const [i,[name,detail]] of campaigns.entries()){
   ctx.save();ctx.translate((i%4+.5)*384,Math.floor(i/4)*88);
   if(i===20){
     ctx.translate(0,44);ctx.scale(.23,.23);ctx.translate(-820.5,-323);
     for(const paths of letters){
       ctx.beginPath();
       for(const loop of paths){
         ctx.moveTo(loop[0],loop[1]);
         for(let p=2;p<loop.length;p+=2)ctx.lineTo(loop[p],loop[p+1]);
         ctx.closePath()
       }
       ctx.fill('evenodd')
     }
     ctx.restore();continue
   }
   const serif=[0,1,5,8,10,12,19,22,23,29].includes(i);
   ctx.font=serif?'56px Georgia, serif':[7,9,11,28].includes(i)?'italic bold 56px Georgia,serif':'950 59px Helvetica Neue,Arial,sans-serif';
   const w=ctx.measureText(name).width;
   ctx.save();ctx.scale(Math.min(1.55,355/w),1);ctx.fillText(name,0,37);ctx.restore();
   ctx.letterSpacing='3.5px';ctx.font='bold 12px Helvetica, sans-serif';ctx.fillText(detail,0,70,334);
   ctx.restore()
 }
 const rgba=ctx.getImageData(0,0,c.width,c.height).data,mask=new Uint8Array(rgba.length/4);
 for(let i=0;i<mask.length;i++)mask[i]=rgba[4*i];
 const t=new T.DataTexture(mask,c.width,c.height,T.RedFormat);
 c.width=c.height=0;
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
 return t
}

export const panelSource=`
 uniform sampler2D covers,playbill,letter,launchFilm;
 uniform float filmLive;
 uniform vec2 loaded;
 uniform float clock,change,take;
 uniform sampler2D postcard;
 uniform float ratio;
 vec3 groundColour(float j){
   if(j<.5)return vec3(.066,.28,.88);
   if(j<1.5)return vec3(.83,.127,.006);
   if(j<2.5)return vec3(.036,.031,.048);
   if(j<3.5)return vec3(.004,.338,.707);
   if(j<4.5)return vec3(1.,.013,.017);
   if(j<5.5)return vec3(.1,.42,.97);
   if(j<6.5)return vec3(1.,.297,.797);
   return vec3(.36,.698,.05);
 }
 vec2 choice(vec4 signID){
   signID.x=mod(signID.x,32.);
   float a=(clock+signID.z*37.)/(12.8+fract(signID.z*94.)*9.);
   float w=smoothstep(-.075,.075,-sin(3.14159265*a));
   return vec2(mix(signID.x,signID.y,step(.5,w)),abs(w*2.-1.));
 }
 vec3 shot(float i,vec2 uv,float mip){
   vec3 c=groundColour(mod(i,8.));
   if(i<8.){
     vec2 tile=vec2(mod(i,4.),1.-floor(i*.25));
     c=mix(c,pow(textureLod(covers,(tile+uv)*vec2(.25,.5),mip).rgb,vec3(2.2)),loaded.x);
   }else if(i<20.){
     vec2 tile=vec2(mod(i-8.,3.),3.-floor((i-8.)/3.));
     c=mix(c,pow(textureLod(playbill,(tile+uv)*vec2(1./3.,.25),mip).rgb,vec3(2.2)),loaded.y);
   }else{
     if(i==20.)c=vec3(.047,.077,.105);
     if(i==21.)c=vec3(1.,.109,.034);
     if(i==22.)c=vec3(.005,.034,.09);
     if(i==23.)c=vec3(.32,.012,.053);
     if(i==24.)c=vec3(.049,.025,.66);
     if(i==25.)c=vec3(.81,.006,.011);
     if(i==26.)c=vec3(.016,.208,.452);
     if(i==27.)c=vec3(.786,.034,.018);
     if(i==28.)c=vec3(.95,.532,.021);
     if(i==29.)c=vec3(.58,.002,.387);
     if(i==30.)c=vec3(.018,.109,.407);
     if(i==31.)c=vec3(.036,.036,.043);
   }
   return c;
 }
`;
const artwork=panelSource+ferryAd+`
 varying vec2 v;
 varying vec4 info;
 varying vec3 p;
 float ink(float i,vec2 q){
   vec2 a=(vec2(mod(i,4.),floor(.25*i))+clamp(vec2(q.x,1.-q.y),.012,.988))*vec2(.25,.125);
   return texture2D(letter,a).r*step(max(abs(q.x-.5),abs(q.y-.5)),.499);
 }
 void main(){
   vec2 run=choice(info);
   float id=run.x,aspect=info.w;
   float t=clock*.124+info.z*19.;
   float aspectPhoto=id<8.?.8:1.778;
   vec2 size=vec2(min(1.,aspect/aspectPhoto),min(1.,aspectPhoto/aspect));
   vec2 q=.5+(v-.5)*size*.946;
   float lod=clamp(log2(max(.0001,length(fwidth(q))*260.)),0.,5.);
   vec3 rgb=shot(id,q,lod);
   if(id>=20.){
     vec2 g=vec2((v.x-.5)*aspect,v.y-.5);
     float bands=sin((g.x*.59+g.y*.72+t)*11.);
     rgb*=.84+.138*bands;
     rgb+=.134*smoothstep(.89,.93,bands)*rgb;
     if(id==20.){
       float wake=fract(t*.35-g.x*.302);
       rgb+=vec3(.62,1.,.16)*(1.-smoothstep(.09,.52,abs(g.y+sin(g.x*1.3+t)*.42)))*(1.-smoothstep(.0,.6,wake));
     }
   }
   float w=min(.854,3.225/aspect),h=w*aspect*.229;
   float y=id<20.?.124+.13*h:.5;
   vec2 u=vec2((v.x-.5)/w,(v.y-y)/max(h,.065))+.5;
   float mark=ink(id,u);
   if(id<20.){
     float shade=1.-smoothstep(.0,.25+h*.5,abs(v.y-y));
     rgb*=mix(1.,.31,shade*shade)*(1.-.7*ink(id,u+vec2(-.004,.024)));
   }
   vec3 dye=(id==28.)?vec3(.015):id==20.?vec3(.84,1.,.296):vec3(.978,.965,.938);
   rgb=mix(rgb,dye,mark);
   float slot=floor(info.x/32.);
   if(slot==3.){
     // A continuous 16:9 picture, with the spare frontage given to
     // the wordmark. The narrowest installation has a vertical return.
     float spare=aspect-16./9.;
     bool wide=spare>.93;
     vec2 uv=vec2(v.x*aspect*.5625,v.y);
     vec2 paper=vec2((v.x-.5)*aspect,v.y-.5);
     vec3 stock=vec3(.013,.007,.014)+vec3(.47,.049,.013)*exp(-length(paper-vec2(.43*aspect,-.68))*1.86);
     vec2 title=paper/vec2(.84*aspect,.193*aspect)+.5;
     if(filmLive>.5){
       float centre=8./9.;
       float scale=wide?.854*spare:min(.84,3.9*spare);
       vec2 pos=vec2(paper.x-centre,paper.y);
       title=(wide?pos:vec2(pos.y,-pos.x))/vec2(scale,.229*scale)+.5;
     }
     rgb=mix(stock,vec3(.982,.961,.913),ink(20.,title));
     if(filmLive>.5&&uv.x<=1.)rgb=pow(texture2D(launchFilm,uv).rgb,vec3(2.2))*.794;
     run.y=1.;
   }
   if(slot==1.&&change>0.){
     // Four adjacent signs have different proportions. A single metre
     // in the photograph spans the same distance across every cabinet.
     bool tall=ratio<.93,first=p.z< -115.;
     vec2 coord=vec2(p.z+116.27,p.y-29.49);
     vec2 centre=tall?vec2(-11.12,1.83):vec2(0.,-1.38);
     float width=tall?min(15.84,33.*ratio):min(39.07,25.*ratio);
     vec2 size=vec2(width,width/ratio);
     vec2 uv=(coord-centre)/size+.5;
     float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
     vec2 crop=clamp((coord-centre)*.018+.5,.002,.998);
     vec3 back=pow(textureLod(postcard,crop,3.).rgb,vec3(2.2))*.147;
     back=back*vec3(1.,.49,.55)+vec3(.072,.005,.012);
     vec3 photo=pow(texture2D(postcard,clamp(uv,.0,1.)).rgb,vec3(2.2));
     float stroke=1.-smoothstep(.0,.0025,abs(edge+.0071));
     float title=0.;
     if(coord.y<0.){
       if(first)title=ink(22.,(coord-vec2(-9.9,tall?-18.31:-16.12))/vec2(17.31,4.15)+.5);
       else if(!tall)title=ink(30.,(coord-vec2(10.897,-15.43))/vec2(14.15,3.87)+.5);
     }else if(first&&!tall)title=ink(29.,(coord-vec2(-11.16,15.866))/vec2(14.57,4.69)+.5);
     if(!first&&tall){
       // Give the portrait one luminous frame. The right tower carries
       // the running title, like a theatre marquee beside the screen.
       vec2 g=coord-vec2(11.05,0.);
       title=ink(30.,(g-vec2(0.,8.2))/vec2(15.07,3.9)+.5);
       title+=ink(29.,(g+vec2(0.,5.37))/vec2(15.12,4.13)+.5);
       float line=abs(abs(g.x)-7.923);
       title+=.8*(1.-smoothstep(.036,.119,line))*smoothstep(.32,.62,cos(g.y*3.+clock*2.87));
     }
     vec3 print=mix(mix(back,vec3(1.,.891,.682),max(title,stroke)),.681*photo,smoothstep(-.002,.002,edge));
     rgb=mix(rgb,print,change);
     run.y=mix(run.y,1.,change);
   }else rgb*=1.-change*.313;
   if(slot==2.&&take>.5){
     float phase=mod(clock+3.,13.);
     float a=.5-.5*cos(phase*.847);
     vec3 scene=ferry(vec2(.5+(v.x-.5)*aspect*.5625,v.y),.09+.82*a,take);
     scene=mix(scene,vec3(1.),ink(20.,vec2(v.x*1.41-.205,v.y*3.7-.26)));
     rgb=mix(rgb,scene,smoothstep(.0,.5,phase)*(1.-smoothstep(6.9,7.517,phase)));
   }
   vec2 cell=v*vec2(723.*aspect,723.);
   vec2 stripe=smoothstep(vec2(.004),vec2(.16),abs(fract(cell)-.5));
   rgb*=mix(.53+.47*stripe.x*stripe.y,1.,smoothstep(.26,.55,max(fwidth(cell).x,fwidth(cell).y)));
   float edge=min(min(v.x,1.-v.x)*aspect,min(v.y,1.-v.y));
   rgb*=.818+.182*smoothstep(0.,.008,edge);
   vec3 c=(rgb+.005)*mix(.13,1.,run.y)*mix(2.22,4.41,fract(157.*info.z));
   float d=distance(cameraPosition,p);
   gl_FragColor=vec4(mix(vec3(.034,.036,.059),c,exp(-d*.00197)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function campaignsOn(T,scene,light){
 const atlas=panels(T),shared=light.shared;
 const loaded=new T.Vector2();
 Object.assign(shared,{
   covers:{value:streetPlate(T,covers,undefined,()=>loaded.x=1)},
   playbill:{value:streetPlate(T,playbill,undefined,()=>loaded.y=1)},
   letter:{value:type(T)},loaded:{value:loaded}
 });
 let serial=0;
 function wrap(points,y,h,a,b=a,slot=0){
   const span=(u,v)=>hypot(v[0]-u[0],v[1]-u[1]);
   const total=points.slice(1).reduce((w,p,i)=>w+span(points[i],p),0);
   const info=[a+32*slot,b,(++serial*.381966)%1,total/h];
   let offset=0;
   for(let i=1;i<points.length;i++){
     const [x,z]=points[i-1],[u,v]=points[i],w=span(points[i-1],points[i]);
     const n=[(z-v)/w,0,(u-x)/w];
     atlas.quad([[x,y,z],[u,y,v],[u,y+h,v],[x,y+h,z]],n,info,1,1,offset/total,(offset+w)/total);
     if(slot===3)light.film.screen(x,z,u,v,y,h);
     light.cabinet(x,z,u,v,y,h,n);
     light.source((x+u)*.5,y+.5*h,(z+v)*.5,w,h,n,info);
     offset+=w
   }
 }
 function arc(x,z,r,from,to){
   const k=Math.ceil(Math.abs(to-from)*.117);
   return Array.from({length:k+1},(_,i)=>{
     const a=(from+(to-from)*i/k)*PI/180;
     return [x+r*sin(a),z+r*cos(a)]
   })
 }
 const face=(x,z,u,v,...data)=>wrap([[x,z],[u,v]],...data);
 function build(){
   return atlas.draw(scene,new T.ShaderMaterial({uniforms:shared,vertexShader:`
     attribute vec4 tag;varying vec2 v;varying vec4 info;varying vec3 p;
     void main(){v=uv;info=tag;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
   `,fragmentShader:artwork}))
 }
 return {wrap,face,arc,build}
}
