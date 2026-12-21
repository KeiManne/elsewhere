import {fibres,weave} from './fibres.js';
import {volume} from './officeChart.js';
import {reflections} from './taqueriaLight.js';
import {pendant} from './pendant.js';
import {streetPlate} from './streetPlate.js';
import {reliefMap} from './relief.js';
import handMap from './surfaces/palm.webp';
import masa from './surfaces/masa.webp';
import tranvia from './surfaces/tranvia.webp';
import filling from './surfaces/filling.webp';

// One ink plate. Let room light, the damp ring and the glass fall across
// the type in the same shader as the rest of the table.
function coaster(T){
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=320;
 const g=canvas.getContext('2d');
 g.fillStyle='white';g.textAlign='center';
 g.font='bold 30px Helvetica, Arial, sans-serif';
 g.fillText('TAQUERIA',160,55);
 g.fillText('SIN NOMBRE',160,88);
 g.font='bold 12px Helvetica, Arial, sans-serif';
 g.fillText('S O M E W H E R E   I N',160,112);
 g.fillText('C E L E S T I A L   A V E',160,130);
 g.translate(160,254);g.rotate(-.079);
 g.font='bold italic 34px Georgia, serif';
 g.fillText('Tacos perrones!',0,6,247);
 g.strokeStyle='white';g.lineWidth=3;
 g.beginPath();g.ellipse(0,-7,141,45,.045,-1.13,4.89);g.stroke();
 const texture=new T.CanvasTexture(canvas);
 texture.anisotropy=4;
 return texture
}

// All the ingredients on a plate share a single material. Leave the
// underlying colours in place if the detailed surfaces haven't arrived.
export function tableLight(T,room){
 const ready={value:0};
 const photo=streetPlate(T,masa,new T.Texture(),()=>ready.value=1);
 photo.colorSpace=T.SRGBColorSpace;photo.anisotropy=4;
 const printed={value:0};
 const service=streetPlate(T,tranvia,new T.Texture(),()=>printed.value=1);
 service.colorSpace=T.SRGBColorSpace;service.anisotropy=4;
 const shade={value:0},order={value:0};
 const shadow=streetPlate(T,filling,new T.Texture(),()=>shade.value=1);
 shadow.format=T.RedFormat;shadow.generateMipmaps=false;shadow.minFilter=T.LinearFilter;
 const {studioVolume,studioReady,cook,served,clock,barMap,barReady}=room.uniforms;
 const palm=reliefMap(T,studioVolume,handMap);
 const hand={value:new T.Vector3()},lift={value:0},curl={value:0};
 const material=new T.ShaderMaterial({
   lights:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.lights),...fibres(T,studioVolume),studioVolume,studioReady,cook,served,clock,barMap,barReady,hand,lift,curl,order,shade,juice:{value:0},occlusion:{value:shadow},foodMap:{value:photo},ready,printed,service:{value:service},inkPlate:{value:coaster(T)},handMap:{value:palm.plate},detailed:palm.loaded},
   vertexColors:true,side:T.DoubleSide,
   vertexShader:volume+`
     attribute vec3 finish;
     uniform float curl,clock;
     varying vec3 surface,point,wall,local,dye;
     void main(){
       surface=finish;local=position;dye=color;
       vec3 pos=position,dir=normal;
       // Curl the pieces of meat, mushrooms, sauce and toppings with
       // the tortilla, retaining the original coordinates for the bake.
       float k=finish.z;
       if(position.z< -7.&&position.x<0.){
         // The spit turns with the room clock. The texture and the
         // reflected highlights travel with the carved edge.
         float a=.39*clock;
         mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
         vec2 pin=vec2(-1.931,-7.895);
         pos.xz=pin+spin*(pos.xz-pin);
         dir.xz=spin*dir.xz;
       }
       if(curl>0.&&((k<=3.&&k!=1.)||(k>=6.&&k<=9.))&&abs(pos.z)<.06){
         float t=pos.z*19.37;
         pos.z=mix(pos.z,.05163*sin(t),curl);
         pos.y+=curl*(.05163*(1.-cos(t))+.00125);
         dir.yz=mat2(cos(t*curl),-sin(t*curl),sin(t*curl),cos(t*curl))*dir.yz;
       }
       point=(modelMatrix*vec4(pos,1.)).xyz;
       wall=normalize((vec4(normalMatrix*dir,0.)*viewMatrix).xyz);
       roomIrradiance=studioReady>.5?sampleLoft(point,wall):vec3(.867,.678,.447);
       gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
     }`,
   fragmentShader:`
     ${pendant}
     uniform sampler2D foodMap,occlusion,service,handMap,inkPlate;
     uniform float shade,order,printed,detailed,juice;
     uniform float ready,cook,clock,lift;
     uniform vec3 served,hand;
     varying vec3 surface,point,wall,local,dye,roomIrradiance;
     ${weave}
     ${reflections}
     float openSky(vec3 p){
       vec3 q=clamp(p/.0015+vec3(64.,-.5,40.),vec3(.5,0.,.5),vec3(127.5,32.999,79.5));
       vec2 a=vec2((q.x+128.*order)/256.,1.-(q.z+80.*floor(q.y))/2720.);
       return mix(texture2D(occlusion,a).r,texture2D(occlusion,a-vec2(0.,1./34.)).r,fract(q.y));
     }
     // Estimate the gradient across a texel in the local tangent plane.
     vec3 relief(vec3 n,float h){
       vec3 x=dFdx(point),y=dFdy(point);
       vec3 a=cross(y,n),b=cross(n,x);
       float area=dot(x,a);
       vec3 g=(dFdx(h)*a+dFdy(h)*b)*sign(area);
       return normalize(n-g/max(abs(area),1.e-10));
     }
     // A tin glaze with an oxide stripe and a hand-painted petal border.
     vec3 pottery(vec2 uv,float grain){
       float a=atan(uv.x,uv.y+.000001);
       float r=length(uv)+.00031*sin(7.*a)+.00024*sin(15.*a+1.)+.00016*grain;
       float blur=max(fwidth(r),.00019);
       vec3 blue=vec3(.019,.073,.133),ivory=vec3(.842,.779,.61),rust=vec3(.75,.114,.033);
       vec3 glaze=mix(ivory,blue,smoothstep(.112-blur,.112+blur,r));
       float flower=(a+.009*sin(a*6.))*25.;
       float line=edge(r-.107,.00081,blur);
       float petals=length(vec2(sin(flower)*.86,(r-.124)*116.));
       float d=1.-smoothstep(.45,.54+blur*100.,petals);
       glaze=mix(glaze,blue,line);
       glaze=mix(glaze,ivory,max(max(d,edge(r-.115,.00067,blur)),edge(r-.134,.0012,blur)));
       glaze=mix(glaze,rust,max(edge(r-.109,.00054,blur),edge(r-.124+.0026*cos(flower*2.),.0013,blur)));
       return glaze*(.951+.23*grain);
     }
     void main(){
       vec3 eye=normalize(cameraPosition-point),n=normalize(wall);
       if(dot(n,eye)<0.)n=-n;
       float k=floor(surface.z+.5);
       vec2 uv=surface.xy;
       vec3 pinch=point-hand;
       vec3 plate=point-served;
       vec3 c=dye;
       float spec=.064,spread=42.,scatter=0.;
       float detail=grain(floor((local.xz+local.y*vec2(.73,-.53))*1540.))-.5;
       float height=.000034*detail;
       float opacity=1.;
       if(k>=1.&&k<=4.){
         vec2 cell=vec2(mod(k-1.,2.),1.-floor((k-1.)*.5));
         vec2 st=(cell+clamp(uv,vec2(.013),vec2(.987)))*.5;
         vec3 tex=texture2D(foodMap,st).rgb;
         vec3 base=k==1.?vec3(.843,.518,.201):k==2.?vec3(.427,.086,.021):k==3.?vec3(.241,.093,.034):vec3(.523,.645,.115);
         float level=dot(tex,vec3(.42,.41,.17));
         c*=mix(base,tex,ready);
         if(k==1.){
           height+=level*.00083*ready;spec=.028;scatter=.08;
         }else if(k==4.){
           spec=.36;spread=96.;height+=level*.00044*ready;scatter=.48;
         }else{
           c*=vec3(.931,.873,.802);
           height+=level*.00148*ready;spec=.194;spread=49.;scatter=.09;
         }
       }else if(k==5.){
         c*=.929+.265*detail;spec=.119;scatter=.1;height*=3.2;
       }else if(k==6.){
         scatter=.36;spec=.096;
         c*=1.+.24*edge(uv.x-.5,.011,.041)+.093*detail;
       }else if(k==7.){
         scatter=.44;spec=.171;spread=99.;
       }else if(k==8.){
         scatter=.2;spec=.146;
         c*=.81+.236*sin(local.z*1030.)+.34*detail;
       }else if(k==9.){
         spec=.327;spread=77.;
         c*=.81+.16*sin(643.*local.x+sin(local.z*742.))+.52*detail;
         height*=2.84;
       }else if(k==10.){
         c*=order>.5?pottery(uv,detail):vec3(.538,.017,.004)*(.964+.134*detail);
         spec=.195;spread=112.;
         float radius=length(uv);
         float under=1.-smoothstep(.084,.106,radius);
         float foot=1.-smoothstep(.012,.038,length(uv-vec2(.055,-.094)));
         opacity*=1.-.819*under*(1.-smoothstep(.008,.089,lift));
         opacity*=1.-.59*foot;
         if(order<.5)opacity*=.56+.44*smoothstep(.093,.113,max(abs(uv.x+.184*uv.y),abs(uv.y-.184*uv.x)));
       }else if(k==11.){
         spec=.83;spread=127.;
       }else if(k==12.){
         vec4 skin=texture2D(handMap,uv);
         float tone=(skin.r-.49)*detailed;
         float nail=smoothstep(.815,.831,uv.y)*smoothstep(.45,.5,uv.x);
         vec3 darker=vec3(.274,.119,.076);
         c=mix(darker*max(.23,.944+.837*tone)+max(tone,0.)*vec3(.136,.088,.062),
           vec3(.485,.218,.181)*(.624+1.34*tone),nail);
         spec=.037+.074*nail;spread=68.;scatter=.153;
         vec3 dx=dFdx(point),dy=dFdy(point);
         vec3 a=cross(dy,n),b=cross(n,dx);
         vec2 du=dFdx(uv),dv=dFdy(uv);
         vec3 r=a*du.x+b*dv.x,s=a*du.y+b*dv.y;
         float inv=inversesqrt(max(1.e-18,max(dot(r,r),dot(s,s))));
         n=normalize(n+detailed*inv*((skin.g-.502)*r+(skin.b-.502)*s)*.112);
         opacity*=1.-.917*(1.-skin.a)*detailed;
         float edge=smoothstep(.069,.14,abs(local.x));
         opacity*=.836+.164*edge;
         height*=.271;
       }else if(k==13.){
         float ink=texture2D(inkPlate,uv).a;
         vec2 delta=point.xz-passEye.xz;
         float heel=length(delta);
         float ring=length(delta+vec2(.009,-.0014));
         float wet=exp(-750.*abs(ring-.052+.00071*detail));
         c*=mix(vec3(.762,.648,.463),vec3(.043,.021,.018),ink);
         c*=.93+detail*.127-.233*wet;
         opacity*=.36+.64*smoothstep(.043,.066,heel);
         spec=.026+.37*wet;spread=118.;
         height+=.000113*detail+.000061*wet;
       }else if(k==14.){
         float knit=denim(vec2(local.x-local.z,local.y+.411*local.z));
         c*=clamp(.88+2.44*knit,.474,2.1);spec=.031;
         height+=knit*.00033;
       }else if(k==19.){
         float r=length(uv);
         float phase=atan(uv.x,uv.y)-clock*3.4906585;
         float track=r*4221.+.522*sin(3.*phase);
         float zoom=1.-smoothstep(.002,.004,fwidth(r));
         spec=.097+.147*pow(abs(cos(atan(uv.x,uv.y)-.647)),8.);
         c*=.93+.344*zoom*sin(track);spread=122.;
         if(r<.0495){
           vec2 stamp=r*vec2(sin(phase),cos(phase));
           float ink=max(edge(r-.031,.0009,.001),edge(r-.036,.002,.001));
           float cut=edge(stamp.x,.009,.001)*step(-.023,stamp.y)*step(.006,stamp.y);
           c=mix(vec3(.72,.248,.043),vec3(.097,.028,.024),max(ink,cut));spec=.015;
         }
       }else if(k>=15.){
         vec2 cell=vec2(mod(k-15.,2.),float(k>16.));
         vec3 tex=texture2D(service,(cell+clamp(uv,vec2(.012),vec2(.988)))*.5).rgb;
         float level=dot(tex,vec3(.42,.41,.17));
         if(k==15.){
           float stain=length(local.xz*vec2(.92,1.32))+.033*level+.004*sin(local.x*137.+local.z*113.)
             +.003*sin(local.y*130.+local.z*412.)+.003*cos(local.x*283.)+.009*sin(35.*local.z);
           float grease=1.-smoothstep(.067,.108,stain);
           c*=mix(vec3(.85,.79,.74),tex,printed*.62)*mix(vec3(1.),vec3(.831,.56,.31),grease);
           opacity*=1.-.881*(1.-smoothstep(.079,.105,stain))*(1.-smoothstep(.0,.064,lift));
           opacity*=.27+.73*smoothstep(.008,.034,length(local.xz-vec2(.054,-.093)));
           spec=.039+.06*grease;spread=82.;height+=level*printed*.00046;
         }else if(k==16.){
           c*=mix(vec3(.642,.222,.063),tex,printed);
           spec=.066;spread=79.;height+=detail*.000063;
         }else{
           c*=mix(k==17.?vec3(.401,.037,.009):vec3(.176,.203,.023),tex,printed);
           spec=.225;spread=89.;height+=printed*.007*level;
         }
       }
       if(juice>0.&&((k>=1.&&k<=3.)||(k>=6.&&k<=9.))){
         float soaked=juice*(1.-smoothstep(.012,.051,length(local.xz*vec2(.8,1.37))+.011*detail));
         c*=1.-.129*soaked;
         spec+=.248*soaked;spread+=58.*soaked;
       }
       n=relief(n,height);
       vec3 bulb=normalize(vec3(-1.82,1.823,-5.25)-point);
       vec3 light=normalize(vec3(-.628,1.84,-5.25)-point);
       float toward=max(0.,dot(n,light)),side=max(0.,dot(n,bulb));
       vec3 bounce=roomIrradiance;
       float bulbLight=1.-cover(point,n);
       vec3 lambert=vec3(1.,.793,.612)*(.598*toward+.643*side*bulbLight);
       vec3 ambient=vec3(.112,.107,.104)+bounce*.458;
       vec3 wrap=vec3(1.08,.835,.576)*scatter*(.85-.57*toward);
       vec3 surfaceLight=ambient+lambert+wrap;
       if(local.z<-7.&&local.x<0.){
         float coal=1.-smoothstep(.056,.316,length(point.xz-vec2(-1.93,-8.156)));
         surfaceLight+=.25*bounce+vec3(1.22,.264,.091)*coal;
       }
       if(local.z>-.15&&shade>.5&&(k==1.||k==2.||k==3.||k==6.||k==7.||k==8.)){
         vec3 q=local;
         if(k==1.)q=vec3((uv.x-.5)*.2017,min(.006,local.y),(uv.y-.5)*.1867);
         float sky=openSky(q+vec3(0.,k==1.?.0012:.0021,0.));
         opacity*=.147+.883*smoothstep(.015,.814,sky);
       }
       if(k<=11.||k>=15.){
         vec2 underHand=(pinch.xz+vec2(-.34,.21)*pinch.y)*vec2(.69,1.);
         float shadow=(1.-smoothstep(.018,.099,length(underHand)))*smoothstep(.0,.066,-pinch.y);
         opacity*=1.-.694*shadow;
       }
       float rim=1.-clamp(dot(n,eye),0.,1.);
       vec3 reflected=reflect(-eye,n);
       float shine=pow(max(0.,dot(n,normalize(eye+light))),spread);
       shine+=.86*bulbLight*pow(max(0.,dot(n,normalize(eye+bulb))),spread*.61);
       vec3 glint=vec3(1.,.876,.658)*shine*1.81;
       if(k==10.||k==11.||k==9.||k>=17.){
         vec3 sky=kitchenReflection(point,reflected,k==11.?.068:.033);
         glint+=sky*(.37+rim*rim*1.12);
         if(k==11.){
           vec3 back=fromProbe(barMap,point-passEye,reflected,1.84+detail*.61);
           glint+=barReady*back*(.99+rim*.552);
           c*=.082;
         }
       }
       gl_FragColor=vec4((c*surfaceLight+spec*(glint+rim*rim*.38))*opacity,1.);
       #include <colorspace_fragment>
     }`
 });
 return {material,hand:hand.value,lift,curl,order}
}
