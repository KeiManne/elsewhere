import {loftVolume} from './officeChart.js';
import {pit} from './pitBay.js';
import {backWall} from './palms.js';

// Analytic reflections of the two softboxes, picture wall and five windows.
// The streak on the paint follows the eye without another render of the city.
export function racePaint(T,ink,{wash,ready,atlas}){
 const mount=new T.Matrix4().makeRotationY(pit.yaw);
 mount.setPosition(pit.x,0,pit.z);
 return new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{ink:{value:ink},mount:{value:mount},wash,studioVolume:atlas,studioReady:ready},
   vertexShader:loftVolume+`
     attribute vec4 dye;
     uniform mat4 mount;
     varying vec4 tint;
     varying vec2 transfer;
     varying vec3 p,N,V;
     void main(){
       p=(mount*vec4(position,1.)).xyz;
       vec4 mv=modelViewMatrix*vec4(position,1.);
       N=mat3(mount)*normal;
       V=mat3(mount)*(-mv.xyz*mat3(modelViewMatrix));
       transfer=uv;tint=vec4(dye.rgb/255.,dye.a);
       roomIrradiance=studioReady>.5?sampleLoft(p,normalize(N)):vec3(.67,.594,.53);
       gl_Position=projectionMatrix*mv;
     }`,
   fragmentShader:`
     varying vec3 p,N,V,roomIrradiance;
     varying vec4 tint;
     varying vec2 transfer;
     uniform sampler2D ink;
     uniform vec3 wash;
     float strip(float x,float w,float blur){
       return 1.-smoothstep(w,w+blur,abs(x));
     }
     vec3 studio(vec3 R,float blur){
       vec3 sky=mix(vec3(.21,.121,.083),vec3(.161,.174,.194),smoothstep(-.11,.05,R.y));
       vec3 roof=p+R*((3.919-p.y)/max(R.y,.001));
       float bar=min(abs(roof.z+8.81),abs(roof.z+11.54));
       float key=strip(bar,.073,blur)*strip(roof.x,3.34,blur)*step(.0,R.y);
       sky+=vec3(7.2,6.6,5.9)*key;
       sky+=vec3(.68,.38,.16)*strip(bar,.21,blur+.412)*strip(roof.x,3.34,blur)*step(.0,R.y);
       vec3 win=p+R*((-1.05-p.z)/max(.001,R.z));
       float bay=mod(win.x+1.29,2.58)-1.29;
       float open=strip(bay,1.05,.12+blur)*strip(win.x,6.15,.18+blur)*strip(win.y-2.21,1.79,.16+blur)*step(.0,R.z);
       sky+=vec3(2.75,2.95,3.26)*open*(1.-.76*strip(bay,.025,.054+blur));
       vec3 tv=p+R*((p.z+(${-backWall-.226}))/max(.001,-R.z));
       float picture=strip(tv.x,2.651,blur)*strip(tv.y-2.69,1.483,blur)*step(R.z,.0);
       sky+=wash*14.*picture;
       sky+=vec3(1.22,.701,.381)*pow(max(0.,dot(R,normalize(vec3(-1.,.204,.211)))),18.);
       return sky;
     }
     void main(){
       vec3 n=normalize(N),v=normalize(V);
       if(dot(n,v)<0.)n=-n;
       float edge=1.-clamp(dot(n,v),0.,1.);
       float lit=clamp(.58+.42*n.y+.186*n.z,.142,1.4);
       vec3 light=mix(roomIrradiance,vec3(lit),.63);
       light+=wash*(.59+.59*max(0.,-n.z));
       float gloss=floor(tint.a+.5);
       float blur=gloss==2.?.054:gloss==3.?.122:.626;
       vec3 base=tint.rgb*tint.rgb;
       float deposit=texture2D(ink,transfer).r;
       vec3 r=reflect(-v,n);
       float contact=.39+.61*smoothstep(.0,.296,p.y);
       vec3 body=base*(vec3(.174)+.83*light);
       float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
       float hot=pow(max(0.,dot(r,normalize(vec3(.28,.81,-.43)))),22.);
       if(gloss<.5){
         body*=1.+grain*.113;
         body+=vec3(.061,.057,.052)*(hot+edge*edge*.79)*lit;
       }else if(gloss<1.5){
         float k=p.x+p.y+.27*p.z;
         float plies=1.-smoothstep(.001,.005,fwidth(k));
         body*=1.+plies*.14*sin(1481.*k)*sin(1313.*(p.z-p.y));
         body+=studio(r,blur)*(.008+.024*edge*edge);
       }else if(gloss<2.5){
         body+=.31*base*hot;
         body+=studio(r,blur)*(.043+.533*pow(edge,4.));
       }else if(gloss<3.5){
         body=base*(light*.38+1.32*studio(r,blur))+.081*pow(edge,3.);
       }else body=base*2.3;
       if(transfer.x>0.&&deposit<.45)discard;
       gl_FragColor=vec4(body*contact,1.);
       #include <colorspace_fragment>
     }`
 })
}
