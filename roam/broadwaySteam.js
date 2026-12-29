import {neon} from './timesLight.js';
import {glass,lamp} from './civic.js';
import {carts} from './pushcart.js';

// One column per stack, street grate or warming pan. Curl the edges of
// the rising plume in the wind and in the slipstream of passing cabs.
const vertex=neon+`
 attribute vec4 wake;
 varying vec2 q;
 varying vec3 light;
 varying float seed,stack,swirl,grate;
 void main(){
   vec3 p=instanceMatrix[3].xyz;
   float h=instanceMatrix[1].y;
   stack=step(1.,h);grate=wake.w;swirl=wake.z;seed=p.x*.43+p.z*.17;
   vec2 right=normalize(vec2(cameraPosition.z-p.z,p.x-cameraPosition.x));
   q=vec2(position.x,uv.y);
   vec2 drift=vec2(.217,.104)*stack+wake.xy*smoothstep(.04,.84,uv.y);
   p.xz+=right*q.x*h+drift*h*uv.y;
   p.y+=h*uv.y;
   light=stack>.5?.143+splash(p,vec3(0.,1.,0.))*.92:vec3(1.471,1.331,1.12);
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const vapor=neon+`
 uniform float clock;
 varying vec2 q;
 varying vec3 light;
 varying float seed,stack,swirl,grate;
 void main(){
   float t=seed+clock*mix(3.87,2.13,stack);
   float y=q.y,x=q.x;
   vec2 p=vec2(11.*x,7.8*y-t);
   float roll=noise(p*.67+seed)+swirl*.36*sin(p.y*1.65-t*2.1);
   p+=vec2(roll,noise(p*.777+2.93))*(1.74+.55*swirl);
   float gust=noise(p+vec2(.114*t,.286*t));
   x+=(roll-.5)*(.06+.28*y+.16*swirl*y)+(.08*y+.014)*sin(p.y+3.*gust);
   float width=mix(.126,.025,stack)+y*(.189+.11*grate+.08*swirl);
   float w=x/width;
   float density=.636*gust+.248*noise(p*2.566)+.116*noise(p*6.54);
   float steam=exp(-w*w)*smoothstep(.127,.708,density);
   float fade=smoothstep(0.,.042,y)*(1.-smoothstep(.087,1.,y))*(1.-smoothstep(.38,.5,abs(q.x)));
   float alpha=mix(.332,mix(.813,.46,grate),stack);
   gl_FragColor=vec4(light,steam*fade*alpha);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export const stacks=[[9.55,132.8],[-6.88,-115.48]];
export const grates=[[6.65,131.6],[-4.65,-114.2]];

// Compute a passing cab's slipstream impulse on a steam plume.
export function cabSteamCurl(plume,fleet,state,dt,reduced=false){
 if(reduced){
   state[0]=state[1]=state[2]=0;return state
 }
 let tx=0,tz=0,eddy=0;
 for(const car of fleet){
   if(!(car.speed>1.2))continue;
   const dx=plume.x-car.x,dz=plume.z-car.z,d2=dx*dx+dz*dz;
   if(d2>9.5*9.5)continue;
   const d=Math.sqrt(d2+.01),reach=1-d/9.5;
   const power=reach*reach*Math.min(1,car.speed/9);
   const dirX=car.dx??Math.sin(car.yaw||0),dirZ=car.dz??Math.cos(car.yaw||0);
   // Pull along the cab's slipstream while pushing outward from its flank.
   tx+=(dirX*.62+dx/d*.28)*power;
   tz+=(dirZ*.62+dz/d*.28)*power;
   eddy=Math.max(eddy,power)
 }
 const attack=1-Math.exp(-dt*5.5),decay=Math.exp(-dt*1.55);
 state[0]=tx?state[0]+(Math.max(-.68,Math.min(.68,tx))-state[0])*attack:state[0]*decay;
 state[1]=tz?state[1]+(Math.max(-.68,Math.min(.68,tz))-state[1])*attack:state[1]*decay;
 state[2]=eddy>state[2]?state[2]+(eddy-state[2])*attack:state[2]*decay;
 if(Math.abs(state[0])<.001)state[0]=0;
 if(Math.abs(state[1])<.001)state[1]=0;
 if(state[2]<.001)state[2]=0;
 return state
}

export function broadwaySteam(T,scene,rig,street,light){
 const fog=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:vapor,uniforms:light.shared,
   transparent:true,depthWrite:false});
 const count=carts.length+stacks.length+grates.length;
 const geo=new T.PlaneGeometry();
 const wakeData=new Float32Array(count*4);
 const wakeAttr=new T.InstancedBufferAttribute(wakeData,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('wake',wakeAttr);
 const air=new T.InstancedMesh(geo,fog,count);
 const scale=new T.Matrix4(),plumes=[];
 let n=0;
 function plume(x,y,z,h,isGrate=false){
   air.setMatrixAt(n,scale.makeScale(h,h,h).setPosition(x,y,z));
   wakeData[n*4+3]=isGrate?1:0;
   plumes.push({slot:n,x,z,react:h>=1,state:[0,0,0]});
   n++
 }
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
   plume(x,3.94,z,7.293,false)
 }
 // Street-level steam grates along the driving kerb where yellow cabs pass.
 for(const [x,z] of grates){
   rig.box(x,-.126,z,.76,.016,.52,0x25282c);
   for(let i=-3;i<=3;i++)rig.box(x+i*.092,-.117,z,.024,.008,.46,0x14171a);
   plume(x,-.11,z,2.45,true)
 }
 for(const {x,z} of carts)plume(x-.504,1.065,z+.682,.849,false);
 scene.add(air);
 return (dt,fleet,p,reduced=false)=>{
   let dirty=false;
   for(const item of plumes){
     if(!item.react)continue;
     if(p&&(item.x-p.x)**2+(item.z-p.z)**2>95*95)continue;
     const [ox,oz,os]=item.state;
     cabSteamCurl(item,fleet,item.state,dt,reduced);
     if(item.state[0]!==ox||item.state[1]!==oz||item.state[2]!==os){
       const k=item.slot*4;
       wakeData[k]=item.state[0];wakeData[k+1]=item.state[1];wakeData[k+2]=item.state[2];
       dirty=true
     }
   }
   if(dirty)wakeAttr.needsUpdate=true
 }
}
