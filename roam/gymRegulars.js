import {cityHero} from './cityHero.js';

// A timekeeper on the turf bench and the last person still skipping in
// the fenced training area. Neither occupies walkable space.
export function regulars(T,root,api,cast){
 const coach=cityHero(T,api.reduced,{local:'timer',cast,face:8,skin:0x87462d,hair:0x241b19,style:'curl',fit:'tee',top:0xe27224,jean:0x151e2b,trim:0xf4c56c,shorts:true});
 coach.root.position.set(7.49,.104,-7.984);coach.root.rotation.y=1.843;root.add(coach.root);
 const runner=cityHero(T,api.reduced,{local:'runner',cast,face:9,skin:0xc68459,hair:0x211e21,style:'wave',fit:'tank',top:0xcee1ec,jean:0x26456e,trim:0x16284a,shorts:true});
 runner.root.position.set(-4.197,.11,-20.606);runner.root.rotation.y=-2.424;root.add(runner.root);
 const cord=new T.CatmullRomCurve3([[-.393,.037],[-.51,-.343],[-.334,-.932],[0,-1.013],[.334,-.932],[.51,-.343],[.393,.037]].map(([x,y])=>new T.Vector3(x,y,0)));
 const rope=new T.Mesh(new T.TubeGeometry(cord,24,.008,5,false),new T.MeshLambertMaterial({color:0xf7d75a}));
 runner.root.add(rope);rope.position.set(0,.964,-.158);
 // The two waiting for the next round stand clear of the bag arc.
 const rail=[
   {face:11,z:-10.274,skin:0x80452f,hair:0x15151a,style:'curl',top:0xeff1f5,trim:0x36579b},
   {face:12,z:-13.464,skin:0xe19c77,hair:0x422521,style:'wave',top:0x133551,trim:0x96cde3}
 ].map(person=>{
   const member=cityHero(T,api.reduced,{...person,local:'rail',cast,fit:'tee',shorts:true,jean:0x14141f});
   member.root.position.set(-4.341,0,person.z);root.add(member.root);
   return member
 });
 function blocked(x,z){return Math.abs(x+4.341)<.57&&rail.some(m=>Math.abs(z-m.root.position.z)<.52)}
 let watch=0,turns=0,hype=0;
 function update(dt,t,player,remaining,fallen,camera,cheer=0){
   const still=api.reduced;
   watch+=(Number(fallen)-watch)*(still?1:1-Math.exp(-dt*5));
   hype+=(cheer-hype)*(still?1:1-Math.exp(-dt*9));
   coach.update(dt,t,0);coach.seat(1);coach.head.talk(0,Math.max(watch,hype*.75));
   const lean=remaining===null?0:Math.min(1,(30-remaining)*.54,remaining*.21);
   const beat=still?0:Math.cos(t*(3.78+hype*3.4));
   coach.head.rotation.set(-.026+.07*beat+.155*watch-.09*hype,.194+watch*1.064,-watch*.137);
   coach.body.rotation.set(-.196-lean*.093+.26*watch-.08*hype,.488*watch,0);
   for(const {s,arm,elbow,hip,knee,shoe} of coach.limbs){
     hip.rotation.x=1.49;knee.rotation.x=-1.944;shoe.rotation.x=.45;
     arm.rotation.x=.511+(s===1?.175*beat+.67*watch+.44*hype:.32*hype);
     arm.rotation.z=s*(.128+.11*hype);elbow.rotation.x=.69+.286*lean+.461*watch+.38*hype
   }
   for(const [i,m] of rail.entries()){
     const l=m.root.position,interest=remaining!==null;
     m.root.visible=Math.hypot(camera.position.x-l.x,camera.position.z-l.z)>.65||camera.position.y>2.1;
     if(!m.root.visible)continue;
     const focus=Math.atan2(l.x-(interest?player.x:-.65),l.z-(interest?player.z:-11.4));
     m.root.rotation.y=-Math.PI/2+.43*(focus+Math.PI/2);
     m.update(dt,t+i*.51,0);
     const bounce=still?0:Math.sin((6+hype*5)*t+i),bell=remaining!==null&&remaining<3;
     const pump=bell||hype>.25;
     m.head.rotation.y=focus-m.root.rotation.y;
     m.head.talk(0,Math.max(watch*.66,hype*.55),.6*m.head.rotation.y);
     m.head.rotation.x=.059+(lean*.032+.06*hype)*bounce;
     m.body.rotation.x=-.044-.086*lean-.07*hype;
     for(const {arm,elbow,s} of m.limbs){
       arm.rotation.set(pump?.95+.19*bounce:i?.4:.285,-.257*s,s*(.215+.12*hype));
       elbow.rotation.x=pump?1.69:i&&s===1?2.31:1.27
     }
   }
   // One whistle of the cord per revolution, at the bottom of its arc.
   const last=Math.floor(turns);
   if(!still)turns+=dt*2.071;
   const phase=(turns%1)*Math.PI*2;
   const gap=Math.hypot(player.x+4.2,player.z+20.6);
   if(last!==Math.floor(turns)&&gap<10)api.foley('cord',.68*(1-gap/10),-.51);
   runner.root.position.y=.11+(still?0:.108*(.5+.5*Math.cos(phase)));
   runner.update(dt,t+.84,0);runner.head.talk(0);
   rope.rotation.x=still?.86:phase;
   for(const {arm,elbow,s} of runner.limbs){
     arm.rotation.set(-.367,0,s*.336);
     elbow.rotation.x=1.147+.147*Math.sin(phase)
   }
 }
 return {blocked,update}
}
