import test from 'node:test';
import assert from 'node:assert/strict';
import {controls} from './input.js';

function setup(t,id){
 const element=()=>({dataset:{},style:{},children:[],classList:{contains:()=>false},
   append(b){this.children.push(b)},replaceChildren(){this.children=[]},addEventListener(k,fn){this[k]=fn},
   setPointerCapture(){},focus(){},clientWidth:390,getBoundingClientRect:()=>({left:0,top:0,width:104,height:104})});
 const elements={},$=s=>elements[s]??=element(),sent=[],events={};
 $('#joystick').firstElementChild=element();$('#departures').hidden=true;
 globalThis.document={addEventListener(){},createElement:element};
 globalThis.addEventListener=(type,fn)=>events[type]=fn;
 t.after(()=>{delete globalThis.document;delete globalThis.addEventListener});
 const c=controls($,key=>sent.push(key),()=>({id}));c.buttons(id);
 const button=k=>$('#thumbs').children.find(b=>b.dataset.control===k);
 const pointer=(pointerId,x=0,y=0)=>({pointerId,clientX:x+52,clientY:y+52,pointerType:'touch'});
 return {c,button,pointer,sent,events,stage:$('#stage'),read:(dt=.016)=>c.read(dt),stick:$('#joystick'),view:$('#world')}
}

test('Touch race uses one steering axis and holds throttle through drift, item and brake release',t=>{
 const {stick,c,read,button,pointer,sent,stage}=setup(t,'circuit');
 stick.onpointerdown(pointer(1,20,50));assert.equal(read().z,0);
 button('drive').onpointerdown(pointer(2));assert.deepEqual(sent,['drive']);
 c.buttons('racing');const drift=button('jump'),brake=button('brake');
 drift.onpointerdown(pointer(3));assert.ok(read().jump);assert.equal(read().z,1);
 stick.onpointermove(pointer(1,-32,-67));assert.equal(read().x,-1);
 let used=0;
 const item={contains:node=>node===item,click:()=>used++};
 document.elementFromPoint=()=>item;
 stage.touchend({target:{closest:()=>item},changedTouches:[pointer(5)]});
 assert.equal(used,1);assert.ok(read().jump);assert.equal(read().z,1);
 drift.onpointerup({...pointer(3),type:'pointerup'});assert.equal(read().jump,false);
 assert.ok(!read().cancelJump);
 drift.onpointerdown(pointer(6));drift.onpointercancel({...pointer(6),type:'pointercancel'});
 assert.ok(read().cancelJump);assert.ok(!read().cancelJump);
 assert.equal(read().z,1);brake.onpointerdown(pointer(4));assert.equal(read().z,-1);
 brake.onpointercancel(pointer(4));assert.equal(read().z,1);
 c.buttons('circuit');assert.equal(read().z,0);
 c.buttons('freeride');assert.equal(read().z,0)
});

test('Go and Boost drive, brake takes priority and cancelled touches cannot stick',t=>{
 const {c,read,button,pointer,events}=setup(t,'city');c.buttons('driving');
 const gas=button('drive'),brake=button('brake'),boost=button('boost');
 boost.onpointerdown(pointer(1));assert.equal(read().z,1);assert.ok(read().boost);
 gas.onpointerdown(pointer(2));brake.onpointerdown(pointer(3));assert.equal(read().z,-1);
 brake.onlostpointercapture(pointer(3));assert.equal(read().z,1);
 gas.onpointerdown(pointer(4));gas.onpointerup(pointer(4));assert.equal(gas.dataset.down,'');
 events.blur();assert.equal(gas.dataset.down,undefined);assert.equal(read().z,0);
 events.keydown({code:'KeyW'});assert.equal(read().z,1);events.keyup({code:'KeyW'});assert.equal(read().z,0)
});

test('The stick ignores jitter and other pointers while the other thumb turns the camera',t=>{
 const {stick,view,read,pointer}=setup(t,'liner');
 stick.onpointerdown(pointer(1,3,3));assert.equal(Math.hypot(read().x,read().z),0);
 stick.onpointermove(pointer(1,0,-32));stick.onpointercancel(pointer(2));assert.equal(read().z,1);
 view.onpointerdown(pointer(2));view.onpointermove(pointer(2,30,30));const frame=read();
 assert.ok(frame.lookX>frame.lookY&&frame.lookY>0);assert.equal(frame.z,1);
 assert.equal(read().lookX,0);stick.onpointerup(pointer(1));assert.equal(read().z,0)
});

test('Break is held, Place repeats independently and stops on release or world change',t=>{
 const {c,read,button,pointer,sent}=setup(t,'valley');
 const dig=button('primary'),place=button('secondary');
 dig.onpointerdown(pointer(1));place.onpointerdown(pointer(2));assert.ok(read(.31).mine);
 assert.deepEqual(sent,['primary','secondary']);read(.02);assert.equal(sent.length,3);
 place.onpointerup(pointer(2));assert.ok(read(.25).mine);assert.equal(sent.length,3);
 c.buttons('stairs');assert.equal(read().mine,false)
});

test('Pointer capture failures cannot crash controls and hidden tabs unlock pointer lock cleanly',t=>{
 const {stick,view,c,read,button,pointer}=setup(t,'city');
 const failCapture=()=>{throw Error('InvalidStateError')};
 stick.setPointerCapture=view.setPointerCapture=failCapture;
 c.buttons('driving');
 const gas=button('drive');
 assert.equal(gas.type,'button');
 gas.setPointerCapture=failCapture;
 assert.doesNotThrow(()=>{
   stick.onpointerdown(pointer(1,20,0));
   view.onpointerdown(pointer(2,10,10));
   gas.onpointerdown(pointer(3))
 });
 assert.equal(read().z,1);

 let visHandler,unlocked=0;
 document.addEventListener=(type,fn)=>{if(type==='visibilitychange')visHandler=fn};
 document.pointerLockElement=view;
 document.exitPointerLock=()=>{unlocked++;document.pointerLockElement=null};
 const c2=controls(s=>({
   '#world':view,'#departures':{hidden:true},'#joystick':stick,'#thumbs':{dataset:{},children:[],append(){},replaceChildren(){}},
   '#stage':{addEventListener(){}},'#playing':{classList:{contains:()=>false}}
 })[s],()=>{},()=>({id:'city'}));
 document.hidden=true;
 visHandler();
 assert.equal(unlocked,1);
 assert.equal(c2.read(.016).z,0)
});
