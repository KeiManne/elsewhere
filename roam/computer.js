import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {bookmark,titles} from './reading.js';
import {streetPlate} from './streetPlate.js';
import screen from './desktop.jpg';
export function terminal(T,scene,api,x=2.55,y=.743,z=2.04){
 const root=new T.Group();root.position.set(x,y,z);root.rotation.y=-1.59;scene.add(root);
 const shell=0xb4a68e,trim=0x2d2121;
 const cube=new RoundedBoxGeometry(1,1,1,1,.042),keys=[],matrix=new T.Object3D();
 function block(x,y,z,w,h,d,tint){
   matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.updateMatrix();
   keys.push([matrix.matrix.clone(),new T.Color(tint)])
 }
 block(0,.035,0,.54,.07,.375,trim);block(0,.316,-.042,.59,.5,.342,0x9f947d);
 block(0,.316,.127,.591,.499,.012,trim);
 block(0,.316,.177,.606,.514,.088,shell);
 for(let j=0;j<9;j++)for(const side of [-1,1])block(.295*side,.465,-.184+j*.026,.005,.102,.01,trim);
 block(0,.36,.222,.54,.37,.017,trim);block(.135,.127,.222,.22,.017,.019,trim);
 for(let j=0;j<6;j++)block(-.201+j*.023,.129,.222,.012,.036,.018,trim);
 block(0,.023,.398,.54,.046,.192,shell);
 block(-.061,.128,.224,.013,.011,.017,0x98be5d);
 block(0,.046,.4,.526,.006,.164,trim);
 for(let j=0;j<4;j++)for(let i=0;i<12;i++){
   if(j===3&&i>3&&i<9)continue;
   const space=j===3&&i===3,w=space?.253:.038,x=space?0:(i-5.5)*.043;
   const cap=i===11&&j===2?0xc02910:(j===3||!i||i===11)?0x5b5048:0xc3b8a6;
   block(x,.055,.34+.04*j,w,.019,.033,cap);
   if(!space)block(x-.006,.065,.335+.04*j,.006+i%3*.002,.001,.004,cap===0xc3b8a6?trim:shell)
 }
 for(let i=0;i<6;i++)block(0,.567,-.17+i*.021,.39,.005,.007,trim);
 const machine=new T.InstancedMesh(cube,new T.MeshStandardMaterial({roughness:.65}),keys.length);
 keys.forEach(([m,c],i)=>{machine.setMatrixAt(i,m);machine.setColorAt(i,c)});
 machine.castShadow=machine.receiveShadow=true;
 root.add(machine);
 const map=streetPlate(T,screen);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 // Reflections follow the curve of the glass as the player crosses the room.
 const glass=new T.PlaneGeometry(.491,.319,24,16),point=glass.attributes.position;
 for(let i=0;i<point.count;i++){
   const u=point.getX(i)/.246,v=point.getY(i)/.16;
   point.setZ(i,.017*(1-u*u)*(1-v*v))
 }
 glass.computeVertexNormals();
 const display=new T.MeshBasicMaterial({map,toneMapped:false});
 display.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 glassView; varying vec3 glassN;\n'+shader.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     glassView=-mvPosition.xyz;
     glassN=normalMatrix*normal;
   `);
   shader.fragmentShader='varying vec3 glassView; varying vec3 glassN;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 ray=inverseTransformDirection(reflect(-normalize(glassView),normalize(glassN)),viewMatrix);
     float pane=smoothstep(.37,.56,-ray.z)*(1.-smoothstep(.3,.54,abs(ray.y)));
     float edge=1.-.19*dot(vMapUv-.5,vMapUv-.5);
     diffuseColor.rgb=diffuseColor.rgb*edge+vec3(.12,.078,.044)*pane;
   `)
 };
 const face=new T.Mesh(glass,display);
 face.position.set(0,.36,.235);root.add(face);
 const lamp=new T.PointLight(0xffb368,.37,1.91);
 lamp.position.set(0,.49,.59);root.add(lamp);
 // The two computers share the player's last open essay. Repaint only
 // when leaving the reader, including when the title stayed the same.
 const paper=document.createElement('canvas');paper.width=540;paper.height=350;
 const c=paper.getContext('2d');
 let saved;
 function refresh(){
   const entry=bookmark(api.storage);
   if(!entry)return;
   if(!saved){
     saved=new T.CanvasTexture(paper);saved.colorSpace=T.SRGBColorSpace;saved.anisotropy=4;saved.userData.keepCanvas=true;
     face.material.map=saved;map.dispose()
   }
   c.fillStyle='#f9edcf';c.fillRect(0,0,540,350);
   c.fillStyle='#b63524';c.font='italic 31px Georgia';c.fillText('Keith',35,48);
   c.fillStyle='#331d16';c.font='bold 52px Georgia';
   const lines=[''];
   for(const word of titles[entry.id].split(' ')){
     const line=(lines.at(-1)+' '+word).trim();
     if(c.measureText(line).width>463)lines.push(word);else lines[lines.length-1]=line
   }
   lines.slice(0,3).forEach((line,i)=>c.fillText(line,35,119+i*52,470));
   c.fillStyle='#9f9376';
   for(let i=122+lines.length*52;i<317;i+=17)c.fillRect(36,i,430-55*Math.cos(i),5);
   c.fillStyle='#b8321c';c.fillRect(0,339,540*entry.offset,11);saved.needsUpdate=true
 }
 refresh();
 return {position:new T.Vector3(x,y+.36,z),refresh}
}
