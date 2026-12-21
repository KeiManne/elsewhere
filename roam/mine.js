import {railY,pitCart,behindCart} from './pitCart.js';
import {B,depth,landings,haulRoad,camp,vein,mouth,trackY,stopAt} from './seams.js';

const {sin,cos,PI,floor,abs,hypot,exp,min,max}=Math;
const gold=0xf4ae3d,black=0x252329,rust=0x9d402e,cream=0xffe3af;
const request='Follow the rails into the hill. See the gold streaks in the slate? Dig out the sunstone and bring it back.';
const paid='km.vale.service',taken='km.vale.seam',journey='km.vale.vault';

// A lamp on the cap, a striped jersey and a second pencil. The first
// one's still somewhere behind the seat.
export function overalls(add,root,head){
 add(head,black,0,.075,.138,.554,.41,.294);
 add(head,0xd9791f,0,.247,0,.556,.144,.576);
 add(head,gold,0,.339,0,.395,.056,.46);
 add(head,gold,0,.194,-.062,.613,.049,.623);
 add(head,black,0,.254,-.313,.192,.18,.091);
 add(head,cream,0,.254,-.367,.118,.112,.022);
 add(head,0xfffbdf,-.013,.268,-.38,.06,.06,.008);
 add(head,0xb3512f,0,-.017,-.27,.077,.065,.05);
 add(root,0x4d372c,0,1.121,.272,.493,.57,.246);
 add(root,0xd1955b,0,1.337,.31,.51,.094,.197);
 add(root,0x3f574d,0,.956,-.18,.485,.236,.05);
 add(root,0x203939,0,.978,-.21,.306,.114,.012);
 add(root,gold,-.044,1.061,-.203,.033,.109,.021);
 for(const s of [-1,1]){
   add(head,0x5e2d27,s*.12,.116,-.261,.106,.025,.023).rotation.z=s*.096;
   add(head,black,s*.239,-.038,.083,.077,.431,.303);
   add(head,0xfa9152,s*.153,-.034,-.26,.099,.05,.023);
   add(head,gold,s*.266,-.078,-.071,.043,.081,.036);
   add(root,0x305254,s*.19,1.19,-.179,.07,.293,.033);
   add(root,gold,s*.19,1.107,-.207,.057,.053,.016);
   for(let i=0;i<5;i++)add(head,0x562b20,s*(.223+.024*(i&1)),-.223-i*.069,.242,.103,.114,.119)
 }
}

function railway(T,scene,kit,get){
 const {joint,add,bind}=kit;
 const track=joint(scene,0,0,0),seat=joint(scene,-5.5,6,17.5);
 const cells=[],stairs=new Set();
 for(let x=-5;x>=-26;x--)cells.push({x,y:trackY(x),z:17,dx:-1,dz:0,i:-x,surface:true});
 for(const a of haulRoad())if(a.i)cells.push(a);
 for(const a of cells)stairs.add(a.x+','+a.y+','+a.z);
 const rail=0x453942,shine=0xeab679;
 const dummy=new T.Object3D();
 let bars;
 const standing=(x,y,z)=>get(x,y-1,z)&&!get(x,y,z);
 function sync(){
   let count=0;
   for(const {x,y,z,dx,dz,i,surface} of cells.values()){
     const show=standing(x,y,z);
     const place=(c,a,h,b,w,t,d,angle=0)=>{
       if(!bars){add(track,c,x+.5+a,y+h,z+.5+b,w,t,d).rotation.z=angle;return}
       dummy.position.set(x+.5+a,y+h,z+.5+b);
       dummy.rotation.z=angle;
       // Hide the sleeper, bolts and elevated rails with the same cell.
       if(show)dummy.scale.set(w,t,d);
       else dummy.scale.setScalar(0);
       dummy.updateMatrix();bars.setMatrixAt(count++,dummy.matrix)
     };
     if(surface){
       const grade=railY(x+1)-railY(x),span=hypot(1,grade),angle=Math.atan(grade),h=railY(x+.5)-y;
       for(const s of [-1,1]){
         const a=s*.24,tie=h+grade*a;
         place(i%3?0x6b3b27:0x8b5238,a,tie+.008,0,.147*span,.034,.923,angle);
         if(grade)for(const k of [-1,1]){
           place(rail,a,tie*.5,k*.319,.103,tie+.009,.137);
           place(rust,a,.019,k*.319,.204,.049,.204)
         }
         place(rail,0,h+.029,s*.273,span,.041,.076,angle);
         place(shine,0,h+.053,s*.273,span,.012,.045,angle);
         for(const k of [-1,1])place(0xbf915b,a,tie+.034,k*.338,.057,.039,.041,angle)
       }
       continue
     }
     for(const s of [-1,1]){
       const a=s*dz*.273,b=s*dx*.273;
       place(i%3?0x6b3b27:0x8b5238,s*dx*.24,.012,s*dz*.24,dx?.14:.92,.028,dx?.92:.14);
       place(rail,a,.029,b,dx?1:.073,.039,dx?.073:1);
       place(0xbf8459,a,.053,b,dx?1:.041,.012,dx?.041:1)
     }
   }
   if(bars){bars.instanceMatrix.needsUpdate=true;return}
   bind(track);bars=track.children[0];bars.castShadow=false;bars.frustumCulled=false;sync()
 }
 sync();
 const cart=pitCart(kit,seat);
 const terminal=joint(scene,16.5,-93,-11.5);
 for(const s of [-1,1]){
   add(terminal,rail,.635*s,2,0,.16,4,.23);
   add(terminal,shine,.635*s,1.025,0,.172,.185,.27)
 }
 add(terminal,rail,0,2.56,0,1.51,.232,.284);
 add(terminal,rust,0,1.021,0,.76,.76,.42);
 // A vacant socket under the winding drum. The deposited crystal
 // stays here after a trip to the village, even on an old unlocked lift.
 add(terminal,black,0,1.021,-.22,.708,.704,.053);
 add(terminal,gold,0,1.021,-.251,.608,.609,.034);
 add(terminal,rail,0,1.021,-.274,.55,.55,.043);
 add(terminal,black,0,1.021,-.296,.347,.347,.02).rotation.z=PI/4;
 const spindle=joint(terminal,0,2.18,0),key=joint(terminal,0,1.021,-.333);
 add(spindle,rail,0,0,0,.79,.239,.221);
 for(let n=-4;n<=4;n++){
   add(spindle,n%2?gold:shine,n*.083,0,0,.048,.29,.29).rotation.x=n*.31;
 }
 for(const s of [-1,1]){
   add(spindle,rust,.391*s,0,0,.076,.408,.408);
   add(terminal,black,.452*s,2.19,0,.062,.373,.37);
   add(terminal,gold,.392*s,1.75,0,.043,1.19,.043);
   add(terminal,rail,.384*s,.993,0,.179,.194,.367);
   for(let j=0;j<4;j++)add(terminal,shine,.32*s,.74+.191*j,-.252,.033,.035,.045);
   for(const y of [.716,1.312,2.538])add(terminal,black,.637*s,y,.031,.203,.074,.327)
 }
 add(key,0x2757a1,0,0,0,.312,.31,.137).rotation.z=PI/4;
 add(key,0x71c7ff,0,0,-.069,.239,.23,.068).rotation.z=PI/4;
 add(key,0xd4fcff,-.017,.026,-.11,.113,.144,.045).rotation.z=PI/4;
 bind(spindle,key);
 key.children[0].material=new T.MeshBasicMaterial({toneMapped:false});
 add(terminal,cream,0,2.546,-.152,.62,.142,.08);
 for(const s of [-1,1]){
   add(terminal,rail,s*.466,2.225,-.126,.103,.403,.128);
   add(terminal,0x301e19,s*.635,.16,0,.32,.32,.44);
   for(let i=0;i<7;i++)add(terminal,rust,s*.636,.44+i*.296,-.12,.18,.022,.021)
 }
 bind(terminal);
 // Two brass chevrons on a flush steel landing, readable from above.
 const plate=(x,y,z,sign)=>{
   const pad=joint(scene,x,y,z);
   add(pad,black,0,.016,0,1.99,.044,1.99);
   add(pad,rail,0,.045,0,1.81,.046,1.81);
   for(let j=-8;j<=8;j++){
     add(pad,j%3?0x474451:0x675455,0,.067,j*.098,1.739,.009,.086);
     for(const s of [-1,1])add(pad,black,.8*s,.073,j*.098,.094,.009,.031).rotation.y=s*.62
   }
   for(const s of [-1,1]){
     add(pad,gold,s*.895,.075,0,.042,.02,1.84);
     add(pad,gold,0,.075,s*.895,1.8,.02,.042);
     for(let j=0;j<2;j++){
       add(pad,shine,s*.275,.083,sign*(.45*j-.148),.73,.027,.14).rotation.y=sign*s*.64;
       add(pad,0x92989d,s*.744,.09,(j-.5)*1.49,.091,.032,.091)
     }
   }
   bind(pad);
   return pad
 };
 const upper=plate(-3,6,20,1),lower=plate(15,-93,-13,-1);
 upper.visible=false;
 function onRoad(x,y,z){
   const a=floor(x),b=floor(y),c=floor(z);
   return stairs.has(a+','+b+','+c)&&standing(a,b,c)
 }
 function power(active,time){
   key.visible=active;
   spindle.rotation.x=active?time*1.38:0;
   key.rotation.z=active?.12*sin(time*2.76):0;
 }
 return {cart,terminal,upper,lower,onRoad,sync,power}
}

export function pitHead(T,scene,api,kit,get,canReach,pack){
 const {head,arms,root}=kit.person(0xbb5438,black,'Bea'),q=root.position;
 const lips=kit.add(head,black,0,-.079,-.267,.096,.012,.024);
 q.set(camp.x,camp.y,camp.z);root.rotation.y=PI;
 const {cart,terminal,upper,lower,onRoad,sync,power}=railway(T,scene,kit,get);
 const {seat}=cart;
 const finished=()=>!!api.storage.getItem(paid),sent=()=>!!api.storage.getItem(taken);
 const opened=()=>!!api.storage.getItem(journey);
 function settled(pad){
   const {x,y,z}=pad.position;
   for(let i=x-1;i<=x;i++)for(let j=z-1;j<=z;j++)if(!get(i,y-1,j)||get(i,y,j))return false;
   return true
 }
 let offer=0,point=0,job=false,delivery=false,riding=null,clock=0,atEnd=false;
 function talk(){
   if(finished())return api.speak('Bea','Mind the green ones. If you hear a hiss, you’re too close.');
   if(pack.has(B.sunstone)){
     api.speak('Bea','You got it! I’ll swap you my brass pick for that.', 'Give Bea sunstone',()=>{
       if(!pack.has(B.sunstone))return;
       pack.trade(B.sunstone,13,paid);offer=1;delivery=true;api.foley('metal',.65)
     });
     return
   }
   const directions=()=>{
     api.storage.setItem(taken,'1');job=true;api.speak('Bea',request)
   };
   if(sent())directions();
   else api.speak('Bea','They’ve put on a replacement bus. It’s a wheelbarrow. I’m the bus.','What happened?',directions)
 }
 const travel='Ride the mine cart',back='Ride to the village',brake='Get out',call='Call the mine cart';
 const station=()=>seat.position.x<-15;
 function clear(x){
   const j=floor(x),y=trackY(j);
   return get(j,y-1,17)&&!get(j,y,17)&&!get(j,y+1,17)&&!get(j,y+2,17)
 }
 function liftPrompt(text){
   return text==='Power the lift'||text==='Lift to the village'||text==='Lift to the vault'
 }
 function use(prompt,p,warp){
   if(prompt==='Talk to Bea'){talk();return true}
   if(prompt===brake){riding=null;return true}
   if(prompt===call){
     if(get(floor(p.x),floor(p.y),floor(p.z)))return true;
     seat.position.set(p.x<-15?-25.5:-5.5,p.x<-15?1:6,17.5);cart.place(0);
     api.foley('metal',.5);return true
   }
   if(prompt===travel||prompt===back){
     for(let x=-5.5;x>=-25.5;x--)if(!clear(x)){api.note('There’s a break in the track. Check the floor and the two blocks above it.',3.4);return true}
     const direction=prompt===back?1:-1;
     riding={direction,speed:0,travel:0};
     if(direction<0)api.speak('Bea','Stand clear of the doors, please. We’re getting doors next year.',null,null,true);
     api.clear();api.foley('metal',.48);
     return true
   }
   if(liftPrompt(prompt)){
     const down=prompt==='Lift to the vault';
     const destination=down?[14.5,-93,-13.5]:[-3.5,6,20.5];
     if(!warp(...destination)){
       api.note('The landing is blocked. Clear a space at the other end.',3);return true
     }
     if(!opened()){
       pack.trade(B.core,0,journey);
       api.discover('vale-vault','You got the lift running. Catch it by the cart whenever you like.')
     }
     api.clear();api.foley('hoist',.85);return true
   }
   return false
 }
 function advance(dt,p,frame){
   if(!riding)return false;
   const r=riding,u=seat.position,dir=r.direction,end=dir>0?-5.5:-25.5;
   const speed=min(8.05,Math.sqrt(abs(u.x-end)*16));
   const d=dir*min(abs(end-u.x),r.speed*dt);
   r.speed=min(speed,r.speed+8.4*dt);r.travel+=abs(d);
   if(!clear(u.x+d)){riding=null;api.note('Track blocked.',1.8);return false}
   u.x+=d;
   cart.place(d);
   p.set(u.x,max(u.y,trackY(floor(u.x))),u.z);
   frame(dir,cart.pose.height-.209,cart.pose.angle);
   if(r.travel>.96){r.travel-=.96;api.foley('wood',.15+r.speed*.035)}
   if(abs(u.x-end)<.004){riding=null;api.foley('metal',.6)}
   return true
 }
 function update(dt,t,p,revision,nearAnimal){
   if(clock!==revision){clock=revision;sync()}
   let y=floor(q.y);
   while(y>-depth&&!get(floor(q.x),y-1,floor(q.z)))y--;
   while(get(floor(q.x),y,floor(q.z)))y++;
   q.y=y;
   const d=hypot(q.x-p.x,q.z-p.z),line=api.spokenLine,turn=api.spokenTime('Bea');
   const e=1-exp(-dt*8);
   offer*=exp(-dt*3);
   point+=e*((line===request&&turn>.12&&turn<2.49?1:0)-point);
   const angle=d<5?Math.atan2(q.x-p.x,q.z-p.z):PI;
   root.rotation.y+=e*Math.atan2(sin(angle-root.rotation.y),cos(angle-root.rotation.y));
   head.rotation.y=-.49*point+.05*sin(t*1.4);
   head.rotation.x=.087*point+.04*sin(t*3.7)+min(.4,api.mouth('Bea')*.23);
   lips.scale.y=.017+.059*api.mouth('Bea');
   arms[0].rotation.x=.15+point*1.28+offer;arms[0].rotation.z=-.12-.49*point;
   arms[1].rotation.x=.27+.064*sin(1.6*t)+offer;
   if(delivery&&!api.speaking){
     api.note('Brass pick equipped. The cart is yours.',2.9);delivery=false
   }
   if(job&&!api.speaking){job=false;api.note('West mine and sunstone marked on your map.',2.5)}
   const active=opened();
   power(active,t);
   upper.visible=active&&settled(upper);
   lower.visible=settled(lower);
   if(riding)return brake;
   if(opened()&&p.distanceTo(upper.position)<1.6)return 'Lift to the vault';
   if(d<3.04&&abs(q.y-p.y)<2.5&&canReach(q.x,q.y+1.33,q.z,nearAnimal?.91:0))return 'Talk to Bea';
   if(terminal.position.distanceTo(p)<3.05){
     if(!atEnd&&!api.speaking){atEnd=true;api.speak('Bea','End of the line. You can probably see your house from here.',null,null,true)}
     if(opened())return 'Lift to the village';
     if(pack.has(B.core))return 'Power the lift'
   }
   if(finished()&&!nearAnimal){
     if(hypot(p.x-seat.position.x,p.y-seat.position.y,p.z-seat.position.z)<2.05)return station()?back:travel;
     if(hypot(p.x+5.5,p.y-6,p.z-17.5)<1.78||hypot(p.x+25.5,p.y-1,p.z-17.5)<1.78)return call
   }
   return ''
 }
 function goal(p){
   if(!finished()){
     if(pack.has(B.sunstone))return 'Take the sunstone to Bea by the cherry trees.';
     if(sent())return p.x<-21&&p.y>0?'Mine the gold streaks at the end of the rails.':'Follow the rails west to the sunstone.';
     if(p.x>-3.4&&p.z>=17&&hypot(p.x-camp.x,p.y-6,p.z-camp.z)<6.4)return 'Talk to Bea by the cart on the left.'
   }
   if(p.y<1||p.x<-18&&abs(p.z-17)<3&&p.y<5){
     const n=stopAt(p.y);
     if(!opened()&&n>=5)return pack.has(B.core)?'Take a star crystal to the lift at the end of the line.':'Mine a blue star crystal to power the lift.';
     if(!n&&finished())return 'Take the steps beside the seam. Two planks make a bat.'
   }
   return ''
 }
 function marks(){
   const list=[camp,mouth];
   if(sent()&&!finished())list.push(vein);
   if(opened())list.push({x:-3,z:20,name:'Village lift',icon:'ride'});
   if(finished()||opened())list.push({x:16.5,z:-11.5,name:'Vault lift',icon:'ride'});
   return list
 }
 function sit(third){cart.sit(!!riding,third,riding?.direction)}
 function follow(camera){
   behindCart(camera,seat.position.x,riding.direction,api.motion.amount,clear)
 }
 // Foot contact on the raised rails. The rest of the cut is walkable
 // stone. If a player mines out the support they can fall through.
 function railFloor(x,z,radius){
   if(x< -26||x>=-4||abs(z-17.5)>.494)return null;
   const i=floor(x),y=trackY(i);
   if(!get(i,y-1,17)||get(i,y,17))return null;
   return max(railY(x)+.059,trackY(floor(x+radius)))
 }
 return {position:q,seat,sit,follow,railFloor,use,liftPrompt,update,onRoad,advance,marks,goal,get riding(){return !!riding},cancel(){riding=null}}
}
