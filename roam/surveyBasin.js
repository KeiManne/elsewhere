import fines from './surfaces/fines.jpg';
import {gravel} from './landing.js';
import {reliefMap,weather} from './relief.js';
import {surveyTerrain} from './surveyTerrain.js';
import {surveyStation} from './surveyStation.js';

const {min,max,abs,sin,cos,hypot}=Math;
export function* surveyBasin(T,root,key,sun){
 const {site,random,goal,height}=surveyTerrain(key);
 const grit=reliefMap(T,root,fines);
 // Shrink the triangles around the walking route. Linear interpolation
 // against the actual two halves of the cell keeps each print grounded.
 const side=175,half=(side-1)/2;
 const grid=new Float32Array(side),g=new T.PlaneGeometry(1,1,side-1,side-1);
 const pos=g.attributes.position;
 for(let i=0;i<side;i++){
   const t=(i-half)/half;
   grid[i]=t*(31.12+42*t*t+386*t**12)
 }
 for(let row=0;row<side;row++){
   for(let j=0;j<side;j++){
     const x=grid[j],z=grid[row]+goal*.38;
     pos.setXYZ(row*side+j,x,height(x,z),z)
   }
   if(row%18===17)yield
 }
 g.computeVertexNormals();
 function lower(f){
   let a=0,b=side-1;
   while(b-a>1){const j=(a+b)>>1;if(f>grid[j])a=j;else b=j}
   return a
 }
 function ground(x,z){
   z-=goal*.38;
   const i=lower(x),j=lower(z);
   const u=(x-grid[i])/(grid[i+1]-grid[i]),v=(z-grid[j])/(grid[j+1]-grid[j]);
   const a=i+j*side,b=pos.getY(a+1),c=pos.getY(a+side);
   return u+v<=1?(1-u-v)*pos.getY(a)+u*b+v*c:(u+v-1)*pos.getY(a+side+1)+(1-u)*c+(1-v)*b
 }
 yield;
 // Soft volcanic bands show across the valley. Loose grit and small
 // directional ripples take over as the camera reaches boot height.
 const soil=new T.MeshLambertMaterial({color:site.tint});
 soil.grit=grit.plate;
 soil.onBeforeCompile=s=>{
   s.uniforms.soil={value:grit.plate};s.uniforms.soilReady=grit.loaded;
   s.uniforms.rockLight={value:sun};
   s.vertexShader='varying vec3 ridge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridge=position;');
   s.fragmentShader='varying vec3 ridge; uniform sampler2D soil; uniform float soilReady;uniform vec3 rockLight;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 q=ridge.xz+.231*vec2(ridge.y,-ridge.y);
       vec3 bed=texture2D(soil,q*.019).rgb-.5;
       vec2 tile=vec2(.743*q.x+.669*q.y,.743*q.y-.669*q.x);
       vec3 loose=texture2D(soil,tile*.133+bed.gb*.06).rgb-.5;
       vec3 pebbles=texture2D(soil,q*.61+loose.gb*.027).rgb-.5;
       vec3 dust=texture2D(soil,tile*2.11).rgb-.5;
       float grain=.68*bed.r+.63*loose.r+.56*pebbles.r+.54*dust.r;
       float u=tile.x*12.3+sin(q.y*1.63)+sin(tile.y*.71)*1.43+bed.r*8.;
       float rill=sin(u)*(1.-smoothstep(.7,3.3,fwidth(u)));
       float layer=sin(ridge.y*2.81+bed.r*9.6+ridge.x*.12);
       float grainLight=1.+soilReady*clamp(grain+.11*layer+.036*rill,-.56,.47);
       diffuseColor.rgb*=grainLight;
       vec2 tilt=soilReady*(.73*pebbles.gb+.43*loose.gb+.55*dust.gb+vec2(rill*.026));
       diffuseColor.rgb*=1.+clamp(dot(tilt,rockLight.xz)*1.13,-.35,.42);
     `)
 };
 const field=new T.Mesh(g,soil);field.receiveShadow=true;root.add(field);
 const debris=new T.IcosahedronGeometry(1,1);
 const d=debris.attributes.position;
 for(let i=0;i<d.count;i++){
   const x=d.getX(i),y=d.getY(i),z=d.getZ(i);
   const r=.87+.17*sin(x*11+z*17-y*8);
   d.setXYZ(i,r*x,y*r+.16*x,r*z)
 }
 debris.computeVertexNormals();
 const rock=weather(new T.MeshLambertMaterial({color:site.tint}),grit,1.77,1.34,1.04,true);
 const rocks=new T.InstancedMesh(debris,rock,1610);
 const colour=new T.Color(),o=new T.Object3D(),obstacles=[];
 let count=0;
 for(let i=0;i<1610;i++){
   const a=random()*6.2832,bank=i<118,close=i>900,r=bank?18+random()*87:close?2+27*random():6+67*random();
   let x=cos(a)*r,z=sin(a)*r-12;
   if(close){x=14*random()-7;z=goal*random()-2.12}
   if(hypot(x,z-goal)<2||hypot(x,z)<3)continue;
   const sample=random()**3,w=bank?.42+sample*3.4:close?.009+sample*.054:.052+sample*.38;
   if(x*x<6.18&&w>.12)continue;
   const h=w*(.366+.561*random());
   o.position.set(x,ground(x,z)+.07*h,z);
   o.scale.set(w,h,w*(.655+.42*random()));o.rotation.set(random()*.68-.34,a,random()*.42-.21);
   o.updateMatrix();rocks.setMatrixAt(count,o.matrix);
   colour.setScalar(.225+random()*.53);rocks.setColorAt(count++,colour);
   if(h>.348&&r<70)obstacles.push([x,z,w*.89+.21])
 }
 rocks.count=count;rocks.receiveShadow=rocks.castShadow=true;root.add(rocks);
 yield;
 const station=surveyStation(T,root,key,goal);
 return {station,goal,site,ground,obstacles,stones:gravel(T,ground,[rocks],site.gravity)}
}
