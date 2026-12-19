import fines from './surfaces/fines.jpg';
import {gravel} from './landing.js';
import {reliefMap,weather} from './relief.js';
import {surveyGrid} from './surveyGrid.js';
import {surveyTerrain} from './surveyTerrain.js';
import {aerostat} from './aerostat.js';
import {steamWell} from './steamWell.js';
import {solarForge} from './solarForge.js';
import {lunarPitch} from './lunarPitch.js';
import {surveyStation,instruments} from './surveyStation.js';

const {min,max,abs,sin,floor,imul}=Math;
export function* surveyBasin(T,root,key,sun){
 const {site,goal,height,fieldY}=surveyTerrain(key);
 const grit=reliefMap(T,root,fines);
 const {geometry:g,move,ground}=yield* surveyGrid(T,height);
 // Soft volcanic bands show across the valley. Loose grit and small
 // directional ripples take over as the camera reaches boot height.
 const soil=new T.MeshLambertMaterial({color:site.tint});
 soil.grit=grit.plate;
 soil.onBeforeCompile=s=>{
   s.uniforms.soil={value:grit.plate};s.uniforms.soilReady=grit.loaded;
   s.uniforms.rockLight={value:sun};
   s.uniforms.strata={value:new T.Vector3(...(key==='mars'?[1.14,.89,.66]:key==='venus'?[1.03,.88,.45]:[.76,.84,1]))};
   s.vertexShader='varying vec3 ridge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridge=position;');
   s.fragmentShader='varying vec3 ridge; uniform sampler2D soil; uniform float soilReady;uniform vec3 rockLight,strata;\n'+s.fragmentShader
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
       vec3 plane=inverseTransformDirection(normalize(vNormal),viewMatrix);
       float face=smoothstep(.09,.53,length(plane.xz));
       vec2 walls=vec2(.53*ridge.x+.79*ridge.z,.91*ridge.y-.09*ridge.x+.06*ridge.z);
       vec3 shale=texture2D(soil,walls*.035+bed.bg*.084).rgb-.5;
       float thickness=walls.y*.92+shale.r*3.44+bed.b*.73;
       float ledge=sin(thickness+sin(thickness*.78)*.45);
       float split=pow(.5+.5*ledge,9.)*(1.-smoothstep(.42,2.56,fwidth(thickness)));
       float vein=.062*ledge-.24*split+.52*shale.r;
       float blend=soilReady*smoothstep(.0,.7,face+bed.r);
       diffuseColor.rgb*=mix(vec3(1.),strata*(.77+vein),.72*blend);
       float grainLight=1.+soilReady*clamp(grain+.29*shale.r+.036*rill,-.56,.47);
       diffuseColor.rgb*=grainLight;
       vec2 tilt=soilReady*(.73*pebbles.gb+.43*loose.gb+.55*dust.gb+vec2(rill*.026));
       diffuseColor.rgb*=1.+clamp(dot(tilt,rockLight.xz)*1.13,-.35,.42);
     `)
 };
 const field=new T.Mesh(g,soil);field.receiveShadow=true;field.frustumCulled=false;root.add(field);
 const debris=new T.IcosahedronGeometry(1,1);
 const d=debris.attributes.position;
 for(let i=0;i<d.count;i++){
   const x=d.getX(i),y=d.getY(i),z=d.getZ(i);
   const r=.87+.17*sin(x*11+z*17-y*8);
   d.setXYZ(i,r*x,y*r+.16*x,r*z)
 }
 debris.computeVertexNormals();
 const rock=weather(new T.MeshLambertMaterial({color:site.tint}),grit,1.77,1.34,1.04,true);
 // 49 patches with permanent instance slots, stable on a return visit.
 // Only a strip entering at the horizon needs a fresh scattering of stones.
 const span=16,count=42,slots=49*count;
 const rocks=new T.InstancedMesh(debris,rock,slots);
 rocks.frustumCulled=false;rocks.receiveShadow=rocks.castShadow=true;root.add(rocks);
 const colour=new T.Color(),o=new T.Object3D(),obstacles=[];
 const stones=gravel(T,ground,[rocks],site.gravity);
 const data=rocks.instanceMatrix.array,base=new Float32Array(data.length);
 const patches=[],size=new Float32Array(slots);
 const {x:east,z:north}=site.field;
 function scatter(i,j){
   const patch=((i%7+7)%7)*7+(j%7+7)%7,start=patch*count;
   const prior=patches[patch];
   if(prior&&prior.i===i&&prior.j===j)return false;
   patches[patch]={i,j};
   stones.recycle(rocks,start,count);
   let seed=imul(i,23737421)^imul(j,27836639)^imul(site.seed,29284793);
   const roll=()=>((seed=(imul(seed,1664525)+1013904223)>>>0)/4294967296);
   roll();roll();
   for(let k=start;k<start+count;k++){
     const x=(i+roll())*span,z=(j+roll())*span;
     const w=k<start+2?.36+roll()**3*2.35:k<start+10?.048+roll()**3*.27:.013+roll()**2*.061;
     const h=w*(.41+roll()*.56),a=roll()*6.2832;
     const pad=abs(x)<2.8&&z>goal-5&&z<7||abs(x-east)<(key==='luna'?19:12)&&abs(z-north)<(key==='luna'?32:12);
     size[k]=pad&&w>.105?0:w;
     o.position.set(x,-.148*h,z);
     o.scale.set(w,h,w*(.655+.42*roll()));o.rotation.set(roll()*.68-.34,a,roll()*.42-.21);
     o.updateMatrix();o.matrix.toArray(base,16*k);
     colour.setScalar(.18+roll()*.64);rocks.setColorAt(k,colour);
     data[k*16+12]=Infinity
   }
   return true
 }
 function roll(x,z){
   const changed=move(x,z),cx=floor(x/span),cz=floor(z/span);
   if(!changed&&patches.length)return;
   let fresh=false;
   for(let i=cx-3;i<=cx+3;i++)for(let j=cz-3;j<=cz+3;j++)if(scatter(i,j))fresh=true;
   if(fresh)rocks.instanceColor.needsUpdate=true;
   obstacles.length=0;
   for(let i=0,k=0;i<slots;i++,k+=16){
     const a=base[k+12],b=base[k+14],w=size[i];
     const d2=(a-x)**2+(b-z)**2;
     // The moving mesh is invariant underfoot. Leave kicked stones alone.
     if(d2<90&&data[k+12]!==Infinity&&data[k+13]!==-100)continue;
     const radius=w>.31?45:w>.095?27:16;
     const scale=w?min(1,max(0,(1-d2/(radius*radius))*3.14)):0;
     for(let q=0;q<12;q++)data[k+q]=base[k+q]*scale;
     data[k+12]=a;data[k+13]=scale?ground(a,b)+base[k+13]*scale:-100;
     data[k+14]=b;data[k+15]=1
   }
   for(let i=0;i<slots;i+=count)for(let k=i;k<i+2;k++){
     if(size[k]>.46)obstacles.push([base[16*k+12],base[16*k+14],.21+.87*size[k]])
   }
   rocks.instanceMatrix.clearUpdateRanges();rocks.instanceMatrix.addUpdateRange(0,data.length);
   rocks.instanceMatrix.needsUpdate=true
 }
 roll(0,0);
 yield;
 const station=surveyStation(T,root,key,goal);
 yield;
 const kit=instruments(T,root,east,fieldY,north);
 const works=({luna:lunarPitch,mars:aerostat,mercury:solarForge,venus:steamWell})[key](T,kit,site,fieldY,height,sun);
 return {station,goal,site,ground,height,move:roll,fieldY,obstacles,stones,works}
}
