import {B,depth,block} from './seams.js';

export const worn=[13,B.bench,B.lamp,B.coat,B.drill];
export const weapons=[B.bat,B.bow,B.blade,B.fang];
export const meals={
 [B.fruit]:[3,1],[B.stew]:[8,4],[B.tonic]:[2,10],[B.meat]:[7,2]
};
export const equipment={
 13:'The pick doubles your digging speed.',
 [B.drill]:'The crystal pick cuts through rock four times faster.',
 [B.coat]:'The coat absorbs nearly half of each hit.',
 [B.lamp]:'The lamp lights the tunnel ahead. You can keep both hands free.',
 [B.bench]:'You can now make armour and crystal tools on the move.'
};
export function instruction(b,touch){
 const key=(k,v)=>touch?'Tap '+v:'Press '+k;
 if(equipment[b])return equipment[b];
 if(b===B.bow)return touch?'Hold Draw to aim. Release to fire.':'Hold X to aim. Release to fire.';
 if(weapons.includes(b))return key('X','Strike')+' to swing.';
 if(b===B.fruit)return (touch?'Eat to heal.':'G to eat.')+' Hold an apple to lead cattle and sheep.';
 if(meals[b])return key('G',b===B.tonic?'Drink':'Eat')+' to recover health.';
 if(b===B.bone)return 'Offer a bone to the wolf beside the railway.';
 if(b===B.thread)return 'Use silk to string a bow.';
 if(b===B.arrow)return 'Select the bow to shoot.';
 if(b===B.hide)return 'Use hide to line an iron coat.';
 if(b===15)return 'Step on it to bounce.';
 if(block(b))return key('G','Place')+' to build.';
 return ''
}
export const categories=['Build','Hunt','Smith','Cook'];
// Each recipe uses actual units. The order on the bench is a guide, so
// swapping two ingredients does not waste them or change the result.
const plans=[
 [3,[12],2,'Dig up the pale sandstone path.'],
 [2,[11],4,'Chop a log from a tree.'],
 [6,[2,3,2],2,'Make planks and limestone first.'],
 [4,[5,3],4,'Look for pink leaves on the cherry trees.'],
 [15,[7,6,7,2,2],1,'Find jade in the green treetops.'],
 [13,[8,6,8,2,2,2],1,'Dig for slate or bring sunstone to Bea.'],

 [B.bat,[2,2],1,'Make planks from a log.'],
 [B.bow,[2,B.thread,2,B.thread],1,'Hunt a red-eyed spider for silk.'],
 [B.arrow,[8,2],8,'Dig slate from the mouth of the mine.'],
 [B.blade,[B.iron,B.iron,2],1,'Look for pink iron in the mushroom halls.'],
 [B.fang,[B.core,B.core,B.iron,2],1,'Find star crystals in the vault.',true],
 [B.lamp,[B.copper,6,B.copper],1,'Look for green copper in the first cavern.'],

 [B.bench,[2,2,2,2],1,'Make four planks from one cedar log.'],
 [B.coat,[B.iron,B.iron,B.hide,B.iron,B.hide,B.iron],1,'Drowned miners wear tough hide.',true],
 [B.drill,[B.core,B.core,B.core,B.iron,2,2],1,'Take the long stairs into the crystal vault.',true],
 [17,[B.ochre,B.coal],1,'Find red ochre beyond the east pasture.'],
 [19,[9,9,9,9],2,'Find snow on the northern ridge.'],
 [18,[8,B.coal],2,'Mine dark coal from the black seams.'],

 [B.stew,[B.cap,2],1,'Look for glowcaps on the giant mushrooms.'],
 [B.tonic,[5,B.fruit,5],1,'Shake an apple loose by breaking leaves.'],
 [B.fruit,[7,7],1,'Break green leaves to gather fruit.']
];
export const recipes=plans.map(([product,pattern,count,tip,needsBench],i)=>{
 const cost=Array.from(new Set(pattern),id=>[id,pattern.filter(b=>b===id).length]);
 return {product,pattern,cost,count,tip,needsBench,category:Math.floor(i/6)}
});
export const owns=(stock,b)=>worn.includes(b)&&(!!stock[b]||b===13&&!!stock[B.drill]);
export function ready(stock,r){
 return !!r&&!owns(stock,r.product)&&(!r.needsBench||stock[B.bench]>0)&&r.cost.every(([b,n])=>stock[b]>=n)
}
export function match(table){
 const ids=table.filter(Boolean);
 return recipes.find(r=>r.pattern.length===ids.length&&r.cost.every(([b,n])=>ids.filter(v=>v===b).length===n))
}
export const validSupply=b=>Number.isInteger(b)&&(block(b)||b>=28&&b<=B.bat||b===13);
export function validBag(q){
 return q&&[q.x,q.y,q.z].every(Number.isFinite)&&q.y>-depth&&q.y<48&&Math.abs(q.x)<40&&Math.abs(q.z)<40&&
  Array.isArray(q.loot)&&q.loot.length>0&&q.loot.every(item=>Array.isArray(item)&&item.length===2&&validSupply(item[0])&&!worn.includes(item[0])&&Number.isSafeInteger(item[1])&&item[1]>0)
}

// Pixel art for the inventory and the first-person tool palette share
// the same colours. Draw on the existing 40 px swatch.
export function icon(g,b){
 const ink='#312426',cream='#ffedba',steel='#91a5b8',brass='#da8539',wood='#98532b',red='#d64436';
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(2*x,2*y,2*w,2*h)};
 const edge=(c,x,y,w,h)=>{rect(ink,x-1,y-1,w+2,h+2);rect(c,x,y,w,h)};
 const tilt=()=>{g.translate(20,20);g.rotate(.74);g.translate(-20,-20)};
 if(b===B.fruit){
   edge(red,4,7,12,9);rect(red,6,5,8,13);rect('#f27143',4,8,4,6);
   rect(wood,9,3,2,4);rect('#65ab4a',11,2,5,3);rect(cream,6,8,2,2)
 }else if(b===B.bow){
   for(let i=0;i<14;i++){
     const x=7+Math.round(Math.sin(i*Math.PI/13)*6);
     rect(ink,x-1,2+i,4,3);rect(brass,x,3+i,2,1)
   }
   rect(cream,6,3,1,14);rect(wood,12,8,4,4)
 }else if(b===B.coat){
   edge(steel,5,5,10,13);rect('#496382',11,6,4,12);
   for(const x of [2,12])edge(steel,x,4,6,5);
   rect(cream,5,10,2,5);rect(brass,8,14,4,3)
 }else if(b===B.lamp){
   edge('#547165',3,7,14,6);edge(brass,6,5,8,10);rect(cream,7,6,6,6);rect('#fff',8,6,3,3)
 }else if(b===B.stew||b===B.tonic){
   edge(wood,5,11,10,5);edge(b===B.stew?'#c68438':'#6f4938',3,8,14,5);
   rect(b===B.stew?'#ffcc63':red,4,8,12,2);rect(cream,5,8,3,1);
   for(const x of [7,12])rect(cream,x,3,1,3)
 }else if(b===B.bench){
   edge(wood,3,7,14,9);edge(brass,2,4,16,4);rect(ink,7,11,6,6);rect(cream,3,4,14,1);
   rect(steel,11,5,2,6)
 }else if(b===B.bat){
   tilt();edge(wood,9,7,2,12);edge(brass,8,1,4,10);rect(cream,8,1,1,8);rect(cream,9,12,2,5)
 }else if(b===B.drill){
   tilt();edge(wood,9,6,2,13);edge('#36c2eb',4,3,12,4);rect('#c4fcff',4,3,12,1);
   for(const x of [2,16])rect('#70e5ff',x,5,2,4)
 }else if(b===B.blade||b===B.fang){
   tilt();edge(wood,9,12,2,7);edge(b===B.blade?steel:'#3bd8f2',8,2,4,11);
   rect('#fff',8,2,2,10);rect(cream,9,0,2,2);edge(brass,5,12,10,2)
 }else if(b===B.arrow){
   tilt();rect(wood,9,4,2,12);rect(cream,8,14,4,4);edge(steel,8,3,4,2);rect(cream,9,1,2,2)
 }else if(b===B.bone||b===B.meat){
   tilt();edge(cream,9,4,2,13);
   for(const x of [7,10])for(const y of [3,15])rect(cream,x,y,3,3);
   if(b===B.meat){edge('#b95424',5,4,10,8);rect('#e89655',6,4,2,6)}
 }else if(b===B.hide){
   edge(wood,5,5,10,10);rect('#cc8557',6,5,3,10);
   for(const x of [3,12])for(const y of [3,12])rect(wood,x,y,5,5)
 }else if(b===B.thread){
   for(let n=0;n<4;n++){
     edge('#b8bacc',6+(n%2),4+n*3,8,2);rect(cream,6+(n%2),4+n*3,6,1)
   }
 }
}
