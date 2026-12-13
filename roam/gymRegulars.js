import {cityHero} from './cityHero.js';

// A timekeeper on the turf bench and the last person still skipping in
// the fenced training area. Neither occupies walkable space.
export function regulars(T,root,api){
 const coach=cityHero(T,api.reduced,{skin:0x87462d,hair:0x241b19,style:'curl',fit:'tee',top:0xe27224,jean:0x151e2b,trim:0xf4c56c,shorts:true});
 coach.root.position.set(7.49,.104,-7.984);coach.root.rotation.y=1.843;root.add(coach.root);
 const runner=cityHero(T,api.reduced,{skin:0xc68459,hair:0x211e21,style:'wave',fit:'tank',top:0xcee1ec,jean:0x26456e,trim:0x16284a,shorts:true});
 runner.root.position.set(-4.197,.11,-20.606);runner.root.rotation.y=-2.424;root.add(runner.root);
 const cord=new T.CatmullRomCurve3([[-.393,.037],[-.51,-.343],[-.334,-.932],[0,-1.013],[.334,-.932],[.51,-.343],[.393,.037]].map(([x,y])=>new T.Vector3(x,y,0)));
 const rope=new T.Mesh(new T.TubeGeometry(cord,24,.008,5,false),new T.MeshLambertMaterial({color:0xf7d75a}));
 runner.root.add(rope);rope.position.set(0,.964,-.158);
 let watch=0,turns=0;
 return (dt,t,player,remaining,fallen)=>{
   const still=api.reduced;
   watch+=(Number(fallen)-watch)*(still?1:1-Math.exp(-dt*5));
   coach.update(dt,t,0);coach.seat(1);
   const lean=remaining===null?0:Math.min(1,(30-remaining)*.54,remaining*.21);
   const beat=still?0:Math.cos(t*3.78);
   coach.head.rotation.set(-.026+.07*beat+.155*watch,.194+watch*1.064,-watch*.137);
   coach.body.rotation.set(-.196-lean*.093+.26*watch,.488*watch,0);
   for(const {s,arm,elbow,hip,knee,shoe} of coach.limbs){
     hip.rotation.x=1.49;knee.rotation.x=-1.944;shoe.rotation.x=.45;
     arm.rotation.x=.511+(s===1?.175*beat+.67*watch:0);
     arm.rotation.z=s*.128;elbow.rotation.x=.69+.286*lean+.461*watch
   }
   // One whistle of the cord per revolution, at the bottom of its arc.
   const last=Math.floor(turns);
   if(!still)turns+=dt*2.071;
   const phase=(turns%1)*Math.PI*2;
   const gap=Math.hypot(player.x+4.2,player.z+20.6);
   if(last!==Math.floor(turns)&&gap<10)api.foley('cord',.68*(1-gap/10),-.51);
   runner.root.position.y=.11+(still?0:.108*(.5+.5*Math.cos(phase)));
   runner.update(dt,t,0);
   rope.rotation.x=still?.86:phase;
   for(const {arm,elbow,s} of runner.limbs){
     arm.rotation.set(-.367,0,s*.336);
     elbow.rotation.x=1.147+.147*Math.sin(phase)
   }
 }
}
