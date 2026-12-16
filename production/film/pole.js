// Product stage for the spot on both screens at The Palms. Film the
// same car you can walk around. None of the studio lights ship in play.
import * as T from 'three';
import {formula} from '../../roam/formula.js';
import mark from '../../roam/surfaces/fastlane.png';

const {sin,cos}=Math;
window.spot=async width=>{
 const height=Math.round(width*9/16);
 const el=document.createElement('canvas');
 const render=new T.WebGLRenderer({canvas:el,antialias:true,preserveDrawingBuffer:true});
 render.setSize(width,height);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(37,width/height,.02,100);
 const time={value:0},power={value:1},ruby={value:0};
 const rig={wash:{value:new T.Vector3()},ready:{value:0},atlas:{value:null}};
 const make=formula(T,scene,rig);
 let built;do{built=make.next()}while(!built.done);
 const car=built.value;
 scene.clear();scene.add(car);car.position.set(0,0,0);car.rotation.y=0;
 const paint=car.material;
 paint.uniforms.mount.value.identity();
 Object.assign(paint.uniforms,{time,power,ruby});
 paint.fragmentShader=paint.fragmentShader.replace(/vec3 studio[\s\S]+?void main\(\)\{/,`
   uniform float time,power,ruby;
   vec3 studio(vec3 r,float blur){
     float sweep=sin(time*1.674)*.46;
     float w=blur*.34;
     float key=strip(r.x+sweep,.062,w)*max(r.y,.0);
     float side=strip(r.y-.28,.052,w)*max(.0,r.z);
     float rim=strip(r.y-.19+sin(time*2.4)*.053,.083,w)*max(.0,-r.z);
     float line=strip(r.x+.47,.027,w+.025)*max(.0,-r.z);
     return vec3(.032,.022,.03)+vec3(.91,.963,1.)*(13.*key+side*3.2)+mix(vec3(6.76,5.91,5.71),vec3(8.2,.39,.11),ruby)*(rim+line);
   }
   void main(){`).replace('vec3(.174)+.83*light','vec3(.055)+vec3(1.1,.933,.915)*light*power')
   .replace('body*contact','(body+vec3(.283,.031,.01)*edge*edge*ruby)*contact');
 const mirror=car.clone();mirror.scale.y=-1;scene.add(mirror);
 const reflection=new T.WebGLRenderTarget(width,height);
 const stage=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{shine:{value:reflection.texture},time,power,ruby,eye:{value:camera.matrixWorld},inverseLens:{value:camera.projectionMatrixInverse}},
   depthTest:false,depthWrite:false,vertexShader:`
     varying vec2 tex;
     void main(){tex=uv;gl_Position=vec4(position.xy,.999,1.);}
   `,fragmentShader:`
     varying vec2 tex;uniform sampler2D shine;
     uniform float time,power,ruby;uniform mat4 eye,inverseLens;
     float hash(vec2 p){return fract(sin(dot(p,vec2(43.124,73.35)))*19919.671);}
     void main(){
       vec3 d=mat3(eye)*(inverseLens*vec4(tex*2.-1.,1.,1.)).xyz;
       vec3 ground=eye[3].xyz+d*(-eye[3].y/min(-.001,d.y));
       float distanceToWall=length(ground.xz*vec2(.76,1.));
       float sheen=(.05+.04*power)*exp(-.41*abs(distanceToWall-2.51));
       float vignette=dot(tex-.5,tex-.5);
       vec3 studio=mix(vec3(.0014,.0016,.002)+vec3(.31,.221,.233)*(1.-smoothstep(.0,.49,abs(tex.y-.36)))*power,vec3(1.,.008,.014)*(.27+.54*tex.y),ruby);
       vec3 floorLight=mix(vec3(.032,.032,.036),vec3(.127,.012,.018),ruby)*.35+sheen;
       floorLight+=ruby*vec3(.216,.006,.006)*smoothstep(2.1,5.,distanceToWall);
       float close=length(max(abs(ground.xz-vec2(.0,.0))-vec2(1.482,.448),vec2(0.)));
       float x=min(abs(ground.x-1.57),abs(ground.x+1.876));
       float contact=length(max(vec2(x,abs(abs(ground.z)-.79))-vec2(.076,.124),vec2(0.)));
       float ao=(.091+.909*smoothstep(.0,.92,close))*(.1+.9*smoothstep(.0,.38,contact));
       float grain=hash(gl_FragCoord.xy)-.5;
       vec3 glass=vec3(0.);
       float blur=.00058+.002*smoothstep(.0,2.,close);
       for(int i=-3;i<=3;i++){
         float k=float(i);
         glass+=texture2D(shine,tex+vec2(grain,k+.8*grain)*blur*vec2(.52,1.)).rgb/7.;
       }
       vec3 colour=mix(floorLight*ao+.24*glass,studio,smoothstep(3.83,9.,distanceToWall));
       colour*=1.-.99*vignette;
       gl_FragColor=vec4(colour*(1.+grain*.054),1.);
       #include <colorspace_fragment>
     }`
 }));
 stage.renderOrder=-20;stage.frustumCulled=false;scene.add(stage);
 const frame=document.createElement('canvas');frame.width=width;frame.height=height;
 const g=frame.getContext('2d',{alpha:false});
 const logo=new Image();logo.src=mark;await logo.decode();
 g.scale(width/1920,height/1080);
 function take(t){
   time.value=t;power.value=1;ruby.value=0;
   let pos,at,lens,tilt=0;
   if(t<1.4){
     const u=t/1.4;
     pos=[2.604-u*.68,.449+.317*u,1.817];at=[1.516,.398,.803];lens=32;
     power.value=.16+.83*u;tilt=-.037+.091*u
   }else if(t<2.7){
     const u=(t-1.4)/1.3;
     pos=[-1.724+1.995*u,1.052-.28*u,2.409];at=[-.476+.608*u,.421,.415];lens=21;
     power.value=.49;ruby.value=.88
   }else if(t<4.3){
     const u=(t-2.7)/1.6;
     pos=[4.02+1.47*u,.398+1.264*u,-.276+.692*u];at=[.96,.313,0];lens=25+3*u;
     power.value=.58+.45*u
   }else if(t<5.6){
     const u=(t-4.3)/1.3,angle=-.22+.66*u;
     pos=[1.2+sin(angle)*1.3,5.99-u*.52,.51+cos(angle)*.76];at=[.39,.214,0];lens=43;
     tilt=-.116-.052*u;ruby.value=.33
   }else{
     const u=(t-5.6)/2.4;
     pos=[5.874-1.35*u,1.43+.32*u,5.373+.821*u];at=[.347,.94,.06];lens=28.5+.4*u;
     power.value=.84;ruby.value=1
   }
   camera.position.fromArray(pos);camera.lookAt(...at);camera.rotateZ(tilt);camera.fov=lens;
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   car.visible=stage.visible=false;mirror.visible=true;
   render.setRenderTarget(reflection);render.render(scene,camera);
   car.visible=stage.visible=true;mirror.visible=false;
   render.setRenderTarget(null);render.render(scene,camera);
   g.drawImage(el,0,0,1920,1080);
   if(t>=5.6){
     g.drawImage(logo,64,233,1512,198,465,122,990,129);
   }
   return frame.toDataURL('image/jpeg',.978).split(',')[1]
 }
 window.shot=take;
 return {width,height}
}
