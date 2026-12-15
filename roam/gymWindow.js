import dojo from './surfaces/dojo.webp';
import {streetPlate} from './streetPlate.js';

export const gymDoor={x:4.96,z:35.45};

export function slidingFrame(s,box){
 const black=0x171b22;
 for(const edge of [-1,1])box(edge*.56,1.45,0,.063,2.88,.088,black);
 for(const h of [.094,.61,2.53,2.848])box(0,h,0,1.13,.095,.083,h===.61?0x144779:black);
 for(const side of [-1,1]){
   box(-.409*s,1.22,.096*side,.04,.65,.045,0xd1d5da);
   for(const h of [.937,1.5])box(-.409*s,h,.063*side,.04,.043,.069,0x818692)
 }
}

// Beyond the moving doors, reproject the playable room onto the mats,
// ceiling, bag wall and the front of the ring. See production/gym-window.cjs.
export function gymWindow(T,scene){
 const ready={value:0},map=streetPlate(T,dojo,new T.Texture(),()=>ready.value=1);
 map.colorSpace=T.SRGBColorSpace;
 const mat=new T.ShaderMaterial({
   uniforms:{room:{value:map},ready,centre:{value:gymDoor.z}},
   vertexShader:`
     varying vec3 at;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       at=w.xyz;
       gl_Position=projectionMatrix*viewMatrix*w;
     }`,
   fragmentShader:`
     varying vec3 at;
     uniform float ready,centre;
     uniform sampler2D room;
     void main(){
       vec3 v=at-cameraPosition;
       vec3 ray=normalize(vec3(v.z,v.y,-v.x));
       vec3 front=vec3(at.z-centre,at.y-.046,5.61-at.x);
       float reach=(8.23+front.z)/max(.01,-ray.z);
       reach=min(reach,(8.92-sign(ray.x)*front.x)/max(.01,abs(ray.x)));
       reach=min(reach,(ray.y>0.?4.84-front.y:front.y)/max(.01,abs(ray.y)));
       vec3 hit=front+ray*reach-vec3(0.,1.68,1.73);
       vec2 uv=.5+hit.xy/(max(.1,-hit.z)*vec2(2.973,1.27414));
       float edge=max(abs(uv.x-.5),abs(uv.y-.5));
       vec3 gym=texture2D(room,clamp(uv,.002,.998)).rgb;
       vec3 shade=mix(vec3(.014,.018,.023),vec3(.036,.042,.063),smoothstep(-.34,.2,ray.y));
       gl_FragColor=vec4(mix(shade,gym*1.108+.003,ready*(1.-smoothstep(.454,.537,edge))),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const view=new T.Mesh(new T.PlaneGeometry(8.878,2.91),mat);
 view.rotation.y=-Math.PI/2;view.position.set(6.986,1.464,gymDoor.z);scene.add(view)
}
