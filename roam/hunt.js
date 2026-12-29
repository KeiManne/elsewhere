import {B,landings} from './seams.js';
import {weapons} from './provisions.js';
import {contact,wall,groundAt,nextStep} from './tracking.js';
import {burrowModels} from './hollows.js';

const {floor,abs,round,max,min,hypot,exp,atan2,sin,cos,PI}=Math;
const key='km.vale.watch.v1',bond='km.vale.wolf';
const stats={
 miner:{hp:14,h:1.91,r:.36,pace:1.49,drop:B.hide,cause:'A drowned miner caught up with you.'},
 sentry:{hp:10,h:1.93,r:.32,pace:1.87,drop:B.bone,cause:'An arrow found a gap.'},
 pod:{hp:9,h:1.25,r:.45,pace:2.15,drop:B.coal,cause:'The seedpod burst.'},
 huntsman:{hp:8,h:.83,r:.57,pace:2.86,drop:B.thread,cause:'A huntsman got you.'},
 wolf:{hp:18,h:1.2,r:.33,pace:4.23}
};
const range=a=>a.kind==='huntsman'?1.58:1.79;
const dist=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const melee={[B.bat]:5,[B.blade]:8,[B.fang]:13};
const routes=[
 ['miner','huntsman'],['sentry','pod'],['huntsman','miner'],['pod','sentry','miner'],['sentry','huntsman','pod'],['miner','pod']
];
export function hunt(T,scene,api,kit,get,liquid,p,life,pack,dig,blast,hurt){
 const before=scene.children.length;
 const models=burrowModels(T,scene,kit),actors=[],arrows=[],moths=[];
 const meshes=scene.children.slice(before);
 for(const m of meshes)m.userData.warmAlways=true;
 const warmGroup=new T.Group();
 warmGroup.visible=false;
 warmGroup.children.push(...meshes);
 const lamp=new T.Vector4(0,0,0,0);
 let fallen={};
 try{
   const data=JSON.parse(api.storage.getItem(key));
   if(data&&typeof data==='object'&&!Array.isArray(data))fallen=data
 }catch{}
 let swung=false,defending=false,threat=null,cooldown=0,draw=0,held=false,tame=!!api.storage.getItem(bond),clock=0,quiet=2,looking=null;
 function locate(x,y,z,w=3){
   for(let d=0;d<=w;d++)for(let i=-d;i<=d;i++)for(let j=-d;j<=d;j++){
     if(d&&abs(i)!==d&&abs(j)!==d)continue;
     const u=floor(x)+i+.5,v=floor(z)+j+.5;
     const h=groundAt(get,u,y,v);
     if(h!=null&&!liquid(u,v,h+.5))return {x:u,y:h,z:v}
   }
   return null
 }
 function ground(x,z){
   let y=42;
   while(y>5&&(!get(x,y,z)||[5,7,11,25,27].includes(get(x,y,z))))y--;
   return y+1
 }
 function nest(kind,x,y,z,surface=false){
   const spot=locate(x,y,z,5);
   if(!spot)return;
   const sample=stats[kind],id=kind+'/'+x+'/'+z;
   actors.push({...spot,...sample,kind,id,start:sample.hp,home:spot,surface,day:fallen[id]||0,
     step:0,speed:0,wind:0,fuse:0,attack:0,flash:0,mark:0,fall:0,yaw:0,lift:0,wait:1.2,
     alert:0,route:0,goal:null,pushX:0,pushZ:0,stepTime:0,visible:false,tame:false})
 }
 routes.forEach((guards,n)=>{
   const [x,y,z]=landings[n+1];
   guards.forEach((kind,i)=>nest(kind,x+[-3,3,1][i],y,z+[2,-2,4][i]));
   if(n<5)for(let i=0;i<5;i++)moths.push({x:x+.48*i-.9,y:y+1.6+.36*(i%3),z:z+.5+(n===3?2.2:-2.2),phase:n+.7*i})
 });
 for(const [kind,x,z] of [['miner',23,13],['sentry',-23,-8],['huntsman',15,-24],['pod',29,26],['huntsman',-30,19],['sentry',-15,23]]){
   nest(kind,x,ground(x,z),z,true)
 }
 nest('wolf',-8,6,16);
 const wolf=actors.at(-1);
 if(wolf?.kind==='wolf')wolf.tame=tame;
 for(let i=0;i<4;i++)moths.push({x:-27.42,y:2.75,z:16.3+i*.55,phase:2+i*1.8});
 function sound(a,kind,n,yaw){
   const r=dist(a,p);
   api.foley(kind,n*max(.005,1-r/18),((a.x-p.x)*cos(yaw)-(a.z-p.z)*sin(yaw))/max(1,r))
 }
 function visible(a,to,eye=1.36){
   const y=a.y+a.h*.65;
   return wall(get,a.x,y,a.z,to.x-a.x,to.y+eye-y,to.z-a.z)===1
 }
 function hit(a,damage,dx,dz){
   if(a.hp<=0||a.kind==='wolf')return;
   a.hp=max(0,a.hp-damage);a.flash=1;a.alert=4.4;a.mark=1.24;
   const push=damage>5?6.6:3.6;
   a.pushX+=dx*push;a.pushZ+=dz*push;
   dig.burst(a.kind==='pod'?1:a.kind==='miner'?17:8,a.x,a.y+.42*a.h,a.z,a.hp?6:21,a.hp?.53:.98);
   api.foley(a.kind==='sentry'?'rattle':'smack',.58);
   if(!a.hp){
     a.day=life.day;a.fall=.001;a.fuse=0;
     fallen[a.id]=life.day;api.storage.setItem(key,JSON.stringify(fallen));
     if(damage<90){
       pack.earn(a.drop,false,a.kind==='miner'?1:2);
       if(a.kind==='sentry')pack.earn(B.arrow,false,3);
       if(a.kind==='miner')pack.earn(B.meat);
       api.note(a.kind==='sentry'?'Two bones and three arrows.':a.kind==='miner'?'Found hide and a steak.':a.kind==='huntsman'?'Two strands of silk. Enough for a bow.':'Two lumps of coal.',1.9)
     }
   }
 }
 function burst(a){
   hit(a,99,0,0);
   const r=dist(a,p);
   api.foley('boom',.62);
   if(r<4.6&&visible(a,p,.88)){
     if(life.damage(max(1,round(24*(1-r/4.6))),a.cause))hurt((p.x-a.x)/max(.3,r),(p.z-a.z)/max(.3,r),7)
   }
   for(const b of actors)if(!life.lost&&b.hp>0&&b.visible&&dist(a,b)<3.4&&visible(a,b,.63))hit(b,9,0,0);
   blast(a.x,a.y+.5,a.z)
 }
 function shoot(x,y,z,vx,vy,vz,enemy,damage){
   arrows.push({x,y,z,vx,vy,vz,enemy,damage,life:2.7});
   api.foley('bowstring',enemy?.47:.76)
 }
 function projectiles(dt){
   for(let i=arrows.length-1;i>=0;i--){
     const a=arrows[i],{x,y,z,enemy}=a;
     const dx=a.vx*dt,dy=a.vy*dt-3.5*dt*dt,dz=a.vz*dt;
     a.vy-=7*dt;
     let first=wall(get,x,y,z,dx,dy,dz),who;
     if(enemy){
       const f=contact(x,y,z,dx,dy,dz,p,.33,1.74);
       if(f<first){first=f;who=p}
     }else{
       for(const b of actors){
         if(!b.visible||b.kind==='wolf'||!b.hp)continue;
         const f=contact(x,y,z,dx,dy,dz,b,b.r,b.h);
         if(f<first){first=f;who=b}
       }
     }
     a.x+=dx*first;a.y+=dy*first;a.z+=dz*first;
     if((a.life-=dt)<0||first<1){
       arrows.splice(i,1);
       if(first===1)continue;
       if(who===p){
         if(life.damage(a.damage,stats.sentry.cause))hurt(a.vx/14,a.vz/14,2.9);
         if(life.lost)return
       }else if(who)hit(who,a.damage,a.vx/23,a.vz/23);
       else{
         api.foley('cord',.21);dig.burst(8,a.x,a.y,a.z,4,.41);
         if(!a.enemy&&dist(a,p)<15&&pack.amount(B.arrow)<4)api.note('That arrow hit stone.',1)
       }
     }else models.arrow(a)
   }
 }
 function line(yaw,pitch){
   return [-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)]
 }
 function target(yaw,pitch,eye,touch){
   const [x,y,z]=line(yaw,pitch);
   let closest=3.41,found=null;
   for(const a of actors){
     if(!a.visible||!a.hp||a.kind==='wolf')continue;
     const u=a.x-p.x,v=a.z-p.z,w=a.y+a.h*.59-p.y-eye;
     const along=x*u+z*v+y*w;
     if(along<-.2||along>=closest)continue;
     if(hypot(u-x*along,v-z*along)>a.r+(touch?.59:.31)||abs(w-y*along)>.56*a.h+(touch?.58:.24))continue;
     if(visible(a,p,eye)){closest=along;found=a}
   }
   return found
 }
 function attack(id,yaw,pitch,eye,touch){
   const who=target(yaw,pitch,eye,touch);
   if(!weapons.includes(id)&&!who)return defending;
   defending=true;
   if(cooldown>0)return true;
   if(id===B.bow){
     if(!pack.has(B.arrow)){api.note('Craft arrows with slate and cedar planks.',1.7);cooldown=.65}
     else if(!held){held=true;draw=.01;api.foley('cord',.29)}
     return true
   }
   swung=true;api.foley('swing',.37);
   cooldown=id===B.bat?.46:id===B.fang?.29:.368;
   if(who)hit(who,melee[id]||min(pack.pick*2,6),-sin(yaw),-cos(yaw));
   return true
 }
 function control(dt,input,id,yaw,pitch,eye,locked){
   cooldown=max(0,cooldown-dt);
   if(!input.mine)defending=false;
   if(locked){lower();return false}
   if(id!==B.bow){held=false;draw=0}
   if(held){
     draw=min(1,draw+dt*1.24);
     if(!input.mine){
       if(pack.consume(B.arrow)){
         const [x,y,z]=line(yaw,pitch),v=16+21*draw;
         shoot(p.x,p.y+eye-.08,p.z,x*v,y*v+.65,z*v,false,round(5+10*draw));
         cooldown=.39
       }
       held=false;draw=0
     }
     return true
   }
   return !!input.mine&&attack(id,yaw,pitch,eye,input.touch)
 }
 function move(a,vx,vz,dt,climb){
   const u=a.x+vx*dt,v=a.z+vz*dt;
   function tryStep(x,z){
     let h=groundAt(get,x,a.y,z);
     if(h==null&&climb)h=groundAt(get,x,a.y+1,z);
     if(h==null||h<a.y-2||h<6&&liquid(x,z,h+.39)||h>a.y&&get(floor(a.x),h+1,floor(a.z)))return false;
     if(a.surface&&hypot(x,z-16)<10.42)return false;
     a.lift+=a.y-h;a.y=h;a.x=x;a.z=z;return true
   }
   return tryStep(u,v)||tryStep(u,a.z)||tryStep(a.x,v)
 }
 function follow(a,to,dt,pace,chase,climb=false){
   const distX=to.x-a.x,distZ=to.z-a.z;
   if(distX*distX+distZ*distZ>.0001){
     const direction=atan2(-distX,-distZ)-a.yaw;
     a.yaw+=atan2(sin(direction),cos(direction))*(1-exp(-12*dt))
   }
   a.route-=dt;
   if(!chase||!pace)a.goal=null;
   else if(a.route<=0){
     a.route=.34;
     a.goal=nextStep(get,a,to,climb)
   }
   let x=(a.goal||to).x-a.x,z=(a.goal||to).z-a.z,r=max(.2,hypot(x,z));
   if(a.goal&&r<.23){a.route=0;a.goal=null}
   a.speed+=(pace-a.speed)*(1-exp(-dt*11));
   const dx=x/r*a.speed+a.pushX,dz=z/r*a.speed+a.pushZ;
   a.pushX*=exp(-dt*7.8);a.pushZ*=exp(-dt*7.8);
   const oldX=a.x,oldZ=a.z;
   if(abs(dx)+abs(dz)>.001)move(a,dx,dz,dt,climb);
   const advance=hypot(a.x-oldX,a.z-oldZ);
   a.step+=advance*5.1;a.stepTime+=advance;
   a.lift*=exp(-14*dt);
   if(a.stepTime>.96){a.stepTime=0;return true}
 }
 function dog(a,dt,yaw){
   const r=dist(a,p);
   if(!a.tame){
     follow(a,p,dt,0);return
   }
   if(r>14||abs(p.y-a.y)>6){
     const pos=locate(p.x+1.8*sin(yaw),p.y,p.z+1.8*cos(yaw),2);
     if(pos){Object.assign(a,pos);a.goal=null}
   }
   let prey,near=7;
   for(const b of actors)if(b!==a&&b.visible&&b.hp&&b.alert>0&&dist(p,b)<9){
     const d=dist(a,b);
     if(d<near&&visible(a,b,.62)){prey=b;near=d}
   }
   const dest=prey||p;
   if(prey&&near<1.5&&a.wait<=0){
     hit(prey,4,-sin(a.yaw),-cos(a.yaw));a.wait=.84;a.attack=1
   }
   follow(a,dest,dt,prey?(near>1.27?3.86:0):(r>2.6?min(6,r):0),!visible(a,dest,.81));
   if(a.attack>.01)a.attack*=exp(-dt*8)
 }
 function patrol(a,dt,yaw){
   const r=dist(a,p),ranged=a.kind==='sentry',spider=a.kind==='huntsman';
   const clear=r<14&&visible(a,p);
   const safe=a.surface&&hypot(p.x,p.z-16)<10.48;
   if(clear&&!safe&&quiet<=0&&r<(ranged?12:9))a.alert=3.4;
   else a.alert=max(0,a.alert-dt);
   a.attack*=exp(-dt*9);
   if(a.kind!=='pod'&&a.flash>.41){
     a.wind=0;follow(a,p,dt,0,false);return
   }
   if(!a.alert||safe||quiet>0){
     a.wind=a.fuse=0;
     follow(a,a.home,dt,dist(a,a.home)>.55?.87:0,false);return
   }
   let pace=r>1.1?a.pace:0;
   if(a.kind==='pod'){
     if(r<2.34&&clear){
       if(!a.fuse)sound(a,'fuse',.69,yaw);
       a.fuse=min(1,a.fuse+dt/1.54);pace=0;
       if(a.fuse===1){burst(a);return}
     }else a.fuse=max(0,a.fuse-dt*1.91)
   }else if(ranged){
     if(clear&&r<12){
       pace=r<4?-.81:0;
       if(a.wait<=0){
         if(!a.wind)sound(a,'cord',.46,yaw);
         a.wind=min(1,a.wind+dt*1.26);
         if(a.wind===1){
           const duration=max(.07,r/15);
           shoot(a.x,a.y+1.44,a.z,(p.x-a.x)/duration,(p.y+1.05-a.y-1.44)/duration+3.5*duration,(p.z-a.z)/duration,true,4);
           a.wind=0;a.wait=1.76
         }
       }
     }else a.wind=max(0,a.wind-3*dt)
   }else if(a.wait<=0&&(a.wind||r<range(a)+.3&&clear)){
     if(!a.wind)sound(a,spider?'rattle':'windup',.42,yaw);
     a.wind=min(1,a.wind+dt/(spider?.41:.67));pace=0;
     if(a.wind===1){
       a.attack=1;a.wind=0;a.wait=spider?.94:1.31;
       if(clear&&r<range(a)&&life.damage(spider?3:5,a.cause))hurt(-sin(a.yaw),-cos(a.yaw),3.41)
     }
   }
   if(follow(a,p,dt,pace,!clear,spider))sound(a,spider?'grass':'stone',.26,yaw)
 }
 function refresh(a){
   if(a.day===life.day)return false;
   if(a.day){
     Object.assign(a,a.home);a.day=0;a.hp=a.start;a.fall=a.flash=a.wind=a.fuse=a.alert=a.lift=a.speed=a.pushX=a.pushZ=0;a.wait=1.2;a.goal=null
   }
   const h=groundAt(get,a.x,a.y,a.z);
   if(h!=null){a.y=h;return true}
   const pos=locate(a.x,a.y,a.z,3);
   if(!pos)return false;
   Object.assign(a,pos);return true
 }
 function update(dt,yaw,canReach,peace){
   clock+=dt;
   const t=api.reduced?0:clock;
   quiet=peace?1.1:max(0,quiet-dt);looking=null;
   models.reset();threat=null;
   let most=0;lamp.set(0,0,0,0);
   for(const a of actors){
     const isDog=a.kind==='wolf',falling=a.fall>0&&a.fall<1;
     const radius=dist(p,a);
     a.visible=(radius<23||isDog&&a.tame)&&(!a.surface||life.sun<.35)&&(falling||refresh(a));
     if(!a.visible)continue;
     a.wait=max(0,a.wait-dt);
     a.flash=max(0,a.flash-dt*4);a.mark=max(0,a.mark-dt);
     if(falling)a.fall=min(1,a.fall+dt*2.58);
     else if(isDog){
       dog(a,dt,yaw);
       if(radius<2.93&&canReach(a.x,a.y+.75,a.z,.848))looking=a
     }else patrol(a,dt,yaw);
     if(life.lost)return '';
     if(a.hp&&radius<10&&(a.kind==='miner'||a.fuse>0)&&visible(a,p)){
       const pulse=a.fuse?-(.37+1.2*a.fuse)*(.71+.29*cos(t*36)):.72+.064*cos(t*11);
       const offset=a.fuse?0:.67;
       if(Math.abs(pulse)>Math.abs(lamp.w))lamp.set(a.x-sin(a.yaw)*offset,a.y+a.lift+(a.fuse?1.12:1.84),a.z-cos(a.yaw)*offset,pulse)
     }
     if(!isDog&&a.hp&&a.alert>0&&!peace){
       const urgency=1/max(1,radius)+a.fuse*3+.25*a.wind+.63*a.attack;
       if(urgency>most){most=urgency;threat=a}
     }
     models.actor(a,t)
   }
   for(const m of moths)if(dist(m,p)<16){
     const phase=t*.97+m.phase;
     models.moth(m.x+cos(phase)*.571,m.y+.38*sin(phase*1.8),m.z+sin(phase)*.36,t+m.phase)
   }
   projectiles(dt);
   models.upload();
   if(!looking)return '';
   return tame?'Pet your wolf':pack.has(B.bone)?'Give the wolf a bone':'Meet the wolf'
 }
 function pet(command){
   if(!looking||!command.includes('wolf'))return false;
   if(tame){api.note('Both ears down. All is forgiven.',2);looking.attack=1;api.foley('grass',.4)}
   else if(pack.consume(B.bone)){
     looking.tame=tame=true;api.storage.setItem(bond,'1');
     api.foley('bell',.68);api.note('The wolf follows you now. He’ll guard you in the mine.',3)
   }else api.note('He sniffs your hand for a bone. Try the archers down in the mine.',3.2);
   return true
 }
 function occupied(x,y,z){
   return actors.some(a=>a.visible&&a.hp>0&&abs(x+.5-a.x)<.5+a.r&&abs(z+.5-a.z)<.5+a.r&&y<a.y+a.h&&y+1>a.y)
 }
 function lower(){held=swung=defending=false;draw=0}
 function cancel(){
   lower();threat=null;cooldown=0;arrows.length=0;quiet=2.88
 }
 return {attack,control,update,lamp,cancel,lower,pet,occupied,meshes,warmGroup,get threat(){return threat?.hp>0?threat:null},get drawn(){return draw},swing(){const fire=swung;swung=false;return fire}}
}
