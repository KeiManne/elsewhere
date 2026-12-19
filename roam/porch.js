import {places} from './places.js';
import {height,crest} from './terrain.js';
import {sandstone} from './sandstone.js';
import {escarpment,outcrops} from './escarpment.js';
import {traceSun} from './sand.js';
import {weather,reliefMap} from './relief.js';
import shale from './surfaces/shale.jpg';
import {makeSkiff} from '../sun/skiff.js';

const [hx,hz]=places.house.pos;
// In the basin, the room’s north sill at z = -4.68 sits 2.32 m south of the marker.
const sill=7,level=height(hx,hz)+.343;
const {abs,sign}=Math;
let ground;

// Concentrate vertices near the landing. Rows still meet the sharp ridges
// and carry the same sunlight test as the full riding mesh.
function slope(T){
 const g=new T.PlaneGeometry(1,1,204,132);
 g.rotateX(-Math.PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
   const v=p.getZ(i)-.134;
   const z=hz+v*165+v*v*v*(v<0?1430:1329);
   const u=p.getX(i)+.103;
   const fold=T.MathUtils.smoothstep(z,48,96)*(1-T.MathUtils.smoothstep(z,216,270));
   const x=u*230+sign(u)*1150*abs(u)**2.62+hx-crest(z)*fold;
   p.setXYZ(i,x-hx,height(x,z)-level,z-hz-sill)
 }
 return traceSun(T,g)
}

export function vista(T,scene,part,sky,parked){
 const {twilight,uNoise,skyOrigin}=sky.material.uniforms;
 skyOrigin.value.set(hx,level,hz+sill);
 ground??=slope(T);
 const dust=new T.MeshStandardMaterial({color:0xe6d0b4,roughness:.98});
 dust.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{twilight,uNoise,moored:{value:parked?1:0}});
   s.vertexShader='attribute float lee; varying float cover; varying vec3 bed;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     cover=lee;bed=position;
   `);
   s.fragmentShader='uniform sampler2D uNoise; uniform float twilight,moored; varying vec3 bed; varying float cover;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     float d=length(vViewPosition);
     float shadow=smoothstep(.0,.58,cover);
     vec2 p=bed.xz;
     vec3 rippleNoise=texture2D(uNoise,p*.032).rgb;
     float drift=rippleNoise.r;
     float grains=texture2D(uNoise,p*.49).r;
     float ripple=sin(26.*(p.x+.29*p.y)+drift*23.+3.7*sin(p.y*1.67+.68*p.x));
     float fleck=(.047+.127*rippleNoise.g)*ripple*(1.-smoothstep(4.,10.,d))+.142*(grains-.5)+.24*(rippleNoise.b-.5);
     vec3 reflectance=mix(vec3(.92,.82,.78),vec3(.29,.28,.33),shadow);
     outgoingLight=outgoingLight*reflectance*(1.03+fleck+.3*(drift-.5));
     outgoingLight+=vec3(.104,.08,.05)*smoothstep(10.,110.,d)*(1.-twilight);
     // Each nacelle rests on its own pad of compressed sand. The soles
     // leading up to the north step have already begun to fill in.
     vec2 track=mat2(.982,.189,-.189,.982)*(p-vec2(7.5,-9.6));
     float ao=length((abs(track)-vec2(.68,0.))*vec2(1.21,.468));
     float saddle=1.-smoothstep(.2,1.5,length(track*vec2(1.,.74)));
     outgoingLight*=1.-moored*(.72*(1.-smoothstep(.23,.92,ao))+.266*saddle);
     if(p.y<-3.86&&p.y>-10.63&&p.x>5.9&&p.x<10.3){
       float n=(-p.y-4.)/.684;
       float j=floor(n);
       float centre=6.94+.32*sin(j*.51)+1.62*smoothstep(2.,8.,j);
       vec2 toe=vec2(p.x-centre-.14*cos(j*3.14159),fract(n)-.52);
       toe.x-=.14*toe.y+(drift-.5)*.057;
       float mark=1.-smoothstep(.53,1.07,length(toe*vec2(11.,4.23)));
       outgoingLight*=1.-mark*(.28+.16*sin(n*56.))*(1.-.91*smoothstep(7.,10.,n))*moored;
     }
     outgoingLight*=mix(vec3(1.),vec3(.42,.56,1.21),twilight);
     #include <opaque_fragment>
   `)
 };
 const land=new T.Mesh(ground.clone(),dust);
 land.receiveShadow=true;scene.add(land);
 const far=weather(new T.MeshStandardMaterial({roughness:.94,vertexColors:true}),reliefMap(T,scene,shale),9.6,2.8,2.36);
 function ridge(geo,x,y,z,w,h,d,c,yaw){
   if(x<hx-191||z>hz+163)return;
   part(geo,c,x-hx,y-level,z-hz-sill,w,h,d,0,yaw,0,far)
 }
 escarpment(ridge,sandstone(T,2.413,13,2),sandstone(T,4.96,14,2,.49));
 outcrops(ridge,sandstone(T,.7,24,5),sandstone(T,3.2,23,5,.69),sandstone(T,5.12,23,5,.34));
 if(parked){
   const skiff=makeSkiff(T,scene,null,{parked:true}).root;
   skiff.position.set(7.5,-.675,-2.6-sill);skiff.rotation.y=.19
 }
}
