import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {tracks,gravel,landingGear} from './landing.js';
import {lunarSilk} from './lunarSilk.js';

const sun=new T.Vector3(.5,.4,-.67);
const foot={x:2,z:1,ux:.6,uz:-.8,side:-1};
const ground=(x,z)=>x*.03-z*.08+.06*Math.abs(x-z-1);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} vs ${b}`);

test('the four swivel shoes take the slope while the struts compress and then stop uploading',()=>{
 const scene=new T.Scene(),ship=new T.Group(),kicks=[];
 const slope=(x,z)=>.045*x-.061*z;
 const gear=landingGear(T,scene,slope,{kick:(x,z)=>kicks.push([x,z])});
 const [pads,rods,sleeves]=scene.children,m=new T.Matrix4();
 const at=(part,i)=>{part.getMatrixAt(i,m);return new T.Vector3().setFromMatrixPosition(m)};
 ship.position.y=1.03;
 gear(ship,0,false);
 assert.ok(scene.children.every(p=>!p.visible));
 gear(ship,1,false);
 for(let i=0;i<4;i++)near(at(pads,i).y,1.03+.51-.56);
 for(const y of [-.111,-.173,-.1]){
   ship.position.y=y;gear(ship,1,y===-.111);
   for(let i=0;i<4;i++){
     const p=at(pads,i);
     near(p.y,slope(p.x,p.z)+.024);
     assert.ok(new T.Vector3(0,1,0).transformDirection(m).distanceTo(new T.Vector3(-.045,1,.061).normalize())<1e-5);
     near(at(rods,i).y,p.y+.053);
     near(at(sleeves,i).y,y+.51)
   }
 }
 assert.equal(kicks.length,4);
 const versions=scene.children.map(o=>o.instanceMatrix.version);
 gear(ship,1,false);assert.deepEqual(scene.children.map(o=>o.instanceMatrix.version),versions);
 gear(ship,0,false);assert.ok(scene.children.every(p=>!p.visible))
});

test('a heel straddling a ridge leaves its print on both faces and even the oldest one gets recycled',()=>{
 const scene=new T.Scene(),feet=tracks(T,scene,ground,()=>.4,sun);
 const [sole,grit]=scene.children;
 feet.print(foot,true);feet.update(.1);
 const g=sole.geometry,p=g.getAttribute('position');
 for(let i=0;i<15;i++)near(p.getY(i),ground(p.getX(i),p.getZ(i))+.003);
 assert.ok(p.getZ(13)<p.getZ(1));
 assert.equal(g.drawRange.count,48);
 assert.equal(grit.count,0);
 for(let i=0;i<128;i++)feet.print({...foot,x:3,side:1},true);
 near(p.getX(7),3);
 assert.equal(g.drawRange.count,g.index.count)
});

test('an impact scatters the stones it touched, settles on the slope and stops uploading',()=>{
 const bed=new T.InstancedMesh(new T.IcosahedronGeometry(),new T.MeshBasicMaterial(),2);
 const rock=new T.Matrix4(),point=new T.Vector3();
 for(const [i,x] of [.1,1.2].entries()){
   bed.setMatrixAt(i,rock.makeScale(.04,.038,.04).setPosition(x,ground(x,0)-.04*.14,0))
 }
 const read=i=>{bed.getMatrixAt(i,rock);return point.setFromMatrixPosition(rock)};
 const field=gravel(T,ground,[bed]);
 field.kick(0,0,1);
 for(let n=0;n<15;n++)field.update(1/60);
 const p=read(0);
 assert.ok(p.x>.22&&p.y>ground(p.x,0)+.028);
 for(let n=0;n<210;n++)field.update(1/60);
 const pos=read(0);
 near(pos.y,ground(pos.x,pos.z)-.04*.14);
 near(read(1).x,1.2);
 const v=bed.instanceMatrix.version;
 field.update(1/60);
 assert.equal(bed.instanceMatrix.version,v)
});

test('ice carries fine snow downwind, lunar grains keep their takeoff velocity until impact',()=>{
 for(const ice of [false,true]){
   const scene=new T.Scene(),feet=tracks(T,scene,()=>0,()=>.5,sun,ice);
   const grit=scene.children[1],m=new T.Matrix4();
   feet.kick(0,0,18);
   for(let i=0;i<5;i++)feet.kick(0,0,18);
   feet.update(.1);
   assert.equal(grit.count,480);
   grit.getMatrixAt(0,m);const x=m.elements[12];
   feet.update(.1);grit.getMatrixAt(0,m);
   if(ice)assert.ok(m.elements[12]>x*2);
   else near(m.elements[12],x*2);
   for(let i=0;i<150;i++)feet.update(1/60);
   assert.equal(grit.count,0);
   const v=grit.instanceMatrix.version;feet.update(1/60);
   assert.equal(grit.instanceMatrix.version,v)
 }
});

test('scarf settles in still air, follows acceleration and clears both the satchel and the ground',()=>{
 for(const short of [true,false]){
   const scarf=lunarSilk(T,short);
   function tip(){
     const p=new T.Vector3();
     scarf.vertex({setXYZ:(i,x,y,z)=>p.set(x,y,z)},0,1,.5);
     return p
   }
   const reset=tip();
   for(let n=0;n<300;n++)scarf.step(1/60,0,0,0,0);
   const rest=tip();
   for(let n=0;n<120;n++)scarf.step(1/60,0,0,0,0);
   assert.ok(tip().distanceTo(rest)<.017);
   for(let n=0;n<24;n++)scarf.step(1/60,3,0,0,.1);
   assert.ok(tip().z>rest.z+.1);
   for(let n=0;n<240;n++){
     scarf.step(1/60,n<167?3:0,n<162?2.18-n/60*1.62:0,n<12?-.15:0,n<162?.23:0);
     const p=tip();
     assert.ok(p.y> -1.42&&p.z>.34&&p.length()<1.7)
   }
   scarf.step(1/60,4,0,0,0,true);
   assert.ok(tip().equals(reset))
 }
});
