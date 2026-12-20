import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {buildSync} from 'esbuild';

const {outputFiles}=buildSync({stdin:{resolveDir:import.meta.dirname,contents:`
 export {lastTwo,vera,ticketKey,slideAt} from './lastTwo.js';
 export {castMap} from './portFaces.js';
 export {handbill} from './handbills.js';
`},bundle:true,write:false,format:'esm',loader:{'.jpg':'empty','.webp':'empty','.png':'empty'}});
const {lastTwo,vera,ticketKey,slideAt,castMap,handbill}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));

function visit(save=new Map(),reduced=false){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(69,16/9,.064,1650);
 const root=new T.Group(),issued={value:0},uniforms={stock:{value:new T.Texture()},printed:{value:1},entrance:{value:new T.Vector2()},
   deskHand:{value:new T.Vector4()},paperAt:{value:new T.Vector4()},ticketAxis:{value:new T.Vector2()}};
 const player=new T.Vector3(0,0,-1.28);
 root.rotation.y=Math.PI;scene.add(root);
 let t=0,reply,line,drop=0;
 const audio=[];
 const api={hud:{classList:{toggle(){}}},reduced,motion:{amount:1},storage:{getItem:k=>save.get(k),setItem:(k,v)=>save.set(k,v)},
   mouth:()=>0,clear(){},note(){},foley:name=>audio.push(name),
   speak(name,text,button,run){
     reply=run;
     const turn=line={name,text,done:false,elapsed:0};
     return ()=>turn.done
   },
   get speaking(){return !!line},get speaker(){return line?.name},get spokenLine(){return line?.text},
   spokenTime:()=>line?.elapsed??-1,stopVoice(){line=null}
 };
 const tickets=lastTwo(T,scene,api,{root,issued,uniforms,shutter:v=>drop=v},castMap(T));
 const bundle=root.children.at(-1);
 const advance=(frames,input={})=>{
   for(let i=0;i<frames;i++){
     t+=1/60;
     if(line&&!input.waiting)line.elapsed+=1/60;
     camera.position.copy(player);camera.position.y+=1.636;camera.rotation.set(0,Math.PI,0);
     tickets.frame(1/60,t,player,input,camera,69)
   }
 };
 const prompt=()=>tickets.prompt(player,Math.PI);
 const order=()=>{
   assert.equal(prompt(),'Ask for the last two');tickets.use();advance(61);
   assert.equal(line.text,vera.offer);reply();assert.equal(line.text,vera.print)
 };
 function finish(){line.done=true;line=null}
 return {tickets,prompt,order,advance,save,bundle,finish,camera,player,api,issued,audio,get drop(){return drop}}
}

test('Window 05 feeds two stubs with the voice and saves only when the fingers close',()=>{
 const {tickets,prompt,order,advance,save,bundle,finish,api,issued,audio}=visit();
 const [first,second,hand]=bundle.children;
 order();advance(111,{waiting:true});
 assert.equal(first.visible,false);assert.equal(audio.length,0);
 advance(62);assert.ok(first.visible&&!second.visible);
 advance(42);assert.ok(second.visible&&!hand.visible);
 assert.deepEqual(audio,['stubs','stubs']);
 advance(88);assert.equal(prompt(),'');assert.ok(!issued.value);
 finish();advance(16);
 assert.equal(prompt(),'Take both tickets');tickets.use();advance(22);
 assert.ok(hand.visible);assert.equal(save.size,0);
 tickets.use();advance(2);assert.equal(save.get(ticketKey),'G12');
 assert.equal(issued.value,1);assert.equal(tickets.items().length,1);assert.ok(tickets.inHand);
 advance(42);assert.equal(api.spokenLine,vera.dates);finish();advance(210);
 assert.equal(prompt(),'Pocket the tickets');tickets.use();advance(72);
 assert.ok(!bundle.visible&&!tickets.active&&!tickets.inHand);
 assert.equal(prompt(),'Talk to Vera');tickets.use();assert.equal(api.spokenLine,vera.later);
 advance(3,{lookX:.01});assert.equal(api.spokenLine,undefined);
 const next=visit(save);
 assert.equal(next.prompt(),'Talk to Vera');
 next.tickets.read();next.advance(18);
 assert.ok(next.bundle.visible&&next.tickets.inHand);assert.equal(next.prompt(),'Pocket the tickets');
 assert.equal(next.api.spokenLine,undefined)
});

test('Leaving during the offer, print or lift returns the seats to sale',()=>{
 const {order,advance,save,tickets,prompt,bundle,finish,api}=visit();
 prompt();tickets.use();api.stopVoice();advance(55);
 order();advance(82);advance(1,{z:1});advance(50);
 assert.ok(!bundle.visible&&!tickets.active);
 order();advance(185);finish();advance(8);tickets.use();advance(12);
 tickets.cancel();advance(60);
 assert.equal(save.size,0);assert.equal(prompt(),'Ask for the last two');assert.ok(!bundle.visible);
 assert.equal(tickets.prompt({x:2,z:-1.15,y:0},Math.PI),'');
 assert.equal(tickets.prompt({x:0,z:-1.15,y:0},0),'')
});

test('Reduced motion keeps the camera still and can still issue and pocket the pair',()=>{
 const {order,advance,tickets,prompt,camera,finish,bundle}=visit(new Map(),true);
 order();advance(180);finish();advance(5);
 assert.equal(prompt(),'Take both tickets');tickets.use();advance(1);
 assert.equal(prompt(),'Pocket the tickets');assert.equal(camera.fov,69);
 assert.ok(bundle.visible&&tickets.items().length===1);
 tickets.use();advance(1);assert.equal(prompt(),'Talk to Vera');assert.ok(!bundle.visible)
});

test('The shutter responds to nearby shots, waits for quiet and preserves a sale',()=>{
 const entry=visit(new Map([[ticketKey,'G12']]));
 const {tickets,prompt,advance,player}=entry;
 tickets.alarm({x:24,y:0,z:-2});advance(60);assert.equal(entry.drop,0);
 tickets.alarm(player);advance(18);assert.ok(entry.drop>.45&&entry.drop<.69);assert.equal(prompt(),'');
 advance(140);assert.equal(entry.drop,1);
 tickets.alarm(player);advance(145);assert.equal(entry.drop,1);
 advance(89);assert.ok(entry.drop>0&&entry.drop<1);
 advance(66);assert.equal(entry.drop,0);assert.equal(prompt(),'Talk to Vera')
});

test('The two stubs coast forward and a damp handbill settles after a kick',()=>{
 let last=0;
 for(let i=0;i<200;i++){
   const progress=slideAt(i/60);
   assert.ok(progress>=last&&progress-last<.05);
   last=progress
 }
 assert.equal(last,1);
 const paper=handbill(0,0,0);
 assert.equal(paper.gust(.1,0,.05),false);assert.ok(paper.gust(1,0,1.8));
 const advance=n=>{for(let i=0;i<n;i++)paper.step(1/60,-.25,.25,-1,1)};
 advance(9);assert.ok(paper.a.x>0&&paper.a.y>0);
 assert.equal(paper.gust(1,0,1),false);
 advance(214);assert.equal(paper.a.y,0);assert.ok(paper.a.x<=.25);
 const rest={...paper.a};advance(94);assert.deepEqual(paper.a,rest)
});
