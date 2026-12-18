import {neon} from './timesLight.js';
import {glass,lamp} from './civic.js';
import {carts} from './pushcart.js';

// One column per stack or warming pan. Curl the edges of the rising
// plume in the wind and sample incident sign light at both heights.
const vertex=neon+`
 varying vec2 q;
 varying vec3 light;
 varying float seed,stack;
 void main(){
   vec3 p=instanceMatrix[3].xyz;
   float h=instanceMatrix[1].y;
   stack=step(1.,h);seed=p.x*.43;
   vec2 right=normalize(vec2(cameraPosition.z-p.z,p.x-cameraPosition.x));
   q=vec2(position.x,uv.y);
   p.xz+=right*q.x*h+vec2(.217,.104)*h*uv.y*stack;
   p.y+=h*uv.y;
   light=stack>.5?.143+splash(p,vec3(0.,1.,0.))*.92:vec3(1.471,1.331,1.12);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const vapor=neon+`
 uniform float clock;
 varying vec2 q;
 varying vec3 light;
 varying float seed,stack;
 void main(){
   float t=seed+clock*mix(3.87,2.13,stack);
   float y=q.y,x=q.x;
   vec2 p=vec2(11.*x,7.8*y-t);
   float roll=noise(p*.67+seed);
   p+=vec2(roll,noise(p*.777+2.93))*1.74;
   float gust=noise(p+vec2(.114*t,.286*t));
   x+=(roll-.5)*(.06+.28*y)+(.08*y+.014)*sin(p.y+3.*gust);
   float width=mix(.126,.025,stack)+y*.189;
   float w=x/width;
   float density=.636*gust+.248*noise(p*2.566)+.116*noise(p*6.54);
   float steam=exp(-w*w)*smoothstep(.127,.708,density);
   float fade=smoothstep(0.,.042,y)*(1.-smoothstep(.087,1.,y))*(1.-smoothstep(.38,.5,abs(q.x)));
   gl_FragColor=vec4(light,steam*fade*mix(.332,.813,stack));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export const stacks=[[9.55,132.8],[-6.88,-115.48]];
export function broadwaySteam(T,scene,rig,street,light){
 const fog=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:vapor,uniforms:light.shared,
   transparent:true,depthWrite:false});
 const air=new T.InstancedMesh(new T.PlaneGeometry(),fog,carts.length+stacks.length);
 const scale=new T.Matrix4();
 let n=0;
 function plume(x,y,z,h){air.setMatrixAt(n++,scale.makeScale(h,h,h).setPosition(x,y,z))}
 const zinc=glass+0x787b74,orange=0xf8590a;
 for(const [x,z] of stacks){
   street.post(x,z,.528);rig.pad(x,z,.954,.954);
   rig.turn(x,0,z,[[0,.507],[.124,.507],[.149,.449],[.162,.407],[.613,.337],[.631,.324],[.642,.237]],0x282d34,18);
   for(let i=0;i<7;i++)rig.turn(x,.626+.468*i,z,[[0,.272],[.461,.272],[.477,.266]],i%2?0xe8decb:orange,16);
   rig.turn(x,3.911,z,[[0,.283],[.076,.283],[.086,.232],[.021,.222,0x232122]],zinc,16);
   for(const s of [-1,1]){
     rig.bar(x+.397*s,.092,z,x+.326*s,.769,z,.038,zinc,6);
     rig.turn(x+.326*s,.752,z,[[0,.064],[.062,.064],[.133,.043],[.146,0]],lamp+0xee5204,8)
   }
   plume(x,3.94,z,7.293)
 }
 for(const {x,z} of carts)plume(x-.504,1.065,z+.682,.849);
 scene.add(air)
}
