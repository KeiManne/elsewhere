// The carpenter at the near end of the path. The red pencil, brass square
// and leather straps are part of the same block rig as the walking visitors.
export function workClothes(add,root,head){
 const hair=0x443131,edge=0x60403a,ash=0xb59074,apron=0x81432d,welt=0xc07238,brass=0xf7ac46;
 add(head,hair,0,.021,.183,.542,.326,.182);
 add(head,hair,0,.261,-.002,.549,.139,.545);
 add(head,edge,-.066,.345,-.076,.366,.067,.347);
 add(head,edge,.153,.21,-.259,.207,.117,.079);
 add(head,hair,-.112,.176,-.252,.164,.089,.078);
 add(head,hair,0,-.168,-.08,.465,.123,.399);
 add(head,edge,0,-.225,-.157,.316,.074,.266);
 add(head,ash,-.042,-.222,-.292,.094,.055,.012);
 add(head,0xb35a36,0,-.023,-.279,.092,.077,.067);
 for(const s of [-1,1]){
   add(head,hair,.232*s,-.013,-.113,.071,.341,.263);
   add(head,ash,.239*s,.072,-.169,.064,.103,.143);
   add(head,0xc57a4b,.27*s,-.02,-.03,.067,.119,.109);
   add(head,hair,.108*s,.124,-.267,.119,.034,.027).rotation.z=s*.106;
   add(head,edge,.079*s,-.071,-.284,.151,.056,.062);
   add(head,hair,.185*s,-.109,-.253,.094,.147,.049);
   add(root,apron,s*.169,1.203,-.175,.067,.281,.043);
   add(root,apron,s*.101,1.131,.176,.055,.519,.025).rotation.z=s*.538;
   add(root,brass,s*.169,1.177,-.201,.056,.048,.017);
 }
 add(head,0xb53526,.291,.074,-.092,.032,.038,.387).rotation.x=.29;
 add(head,0xffd494,.291,.129,-.288,.032,.038,.065).rotation.x=.29;
 add(root,apron,0,.878,-.19,.541,.467,.049);
 add(root,welt,0,.946,-.226,.379,.173,.037);
 add(root,0x683526,0,.947,-.247,.351,.135,.007);
 add(root,brass,.095,1.01,-.237,.046,.245,.021);
 add(root,brass,.142,1.132,-.237,.139,.029,.021);
 for(let k=0;k<3;k++)add(root,edge,.105,1.037+k*.03,-.25,.032,.009,.006);
 add(root,0x442b27,0,.733,-.226,.566,.073,.045);
 add(root,brass,0,.733,-.253,.118,.076,.017)
}

// Moss keeps his own sample on the stump. Only mining and picking up the
// real cedar block below it changes the player's world or inventory.
export const bench={x:-1,y:6,z:15};
export const carpenter={x:bench.x+.5,z:bench.z-.38,name:'Moss',icon:'person'};
const {sin,cos,PI,atan2,exp,min,max,hypot,floor,abs}=Math;
const clamp=v=>min(1,max(0,v));
function ease(v){v=clamp(v);return v*v*(3-2*v)}

export function joiner(scene,api,model,add,joint,bind,get,canReach){
 const {root,head,arms}=model,{x,z}=carpenter;
 root.position.set(x,bench.y,z);root.rotation.y=PI;
 const mouth=add(head,0x261919,0,-.116,-.294,.116,.016,.016);
 const lids=joint(head,0,.041,-.294);
 for(const s of [-1,1]){
   add(lids,0xcc8449,s*.125,0,0,.108,.084,.013);
   add(lids,0x412621,s*.125,-.017,-.007,.109,.014,.014)
 }
 bind(lids);
 const display=joint(scene,x,bench.y+1,bench.z+.203);
 const planks=[];
 for(let i=0;i<4;i++){
   const plank=joint(display,0,0,0);
   add(plank,i%2?0xb26432:0xc07b40,0,0,0,.546,.057,.144);
   add(plank,0xf9bc77,0,.025,0,.548,.015,.143);
   add(plank,0xd08a4d,.068*(i-1.5),.033,.017,.207,.005,.018);
   add(plank,0x804025,-.068*(i-1),0,.073,.127,.012,.003);
   bind(plank);planks.push(plank)
 }
 const log=()=>get(bench.x,bench.y,bench.z)===11;
 let lesson=-1,reach=0,turn=0,showing=0;
 const show='Here, watch this. You get four planks out of one cedar log.';
 function talk(){
   if(api.storage.getItem('km.vale.planks')){
     api.speak('Moss','Hey, you did it. That’s half a bridge right there. Well, across a puddle.');
     return
   }
   if(!display.visible){
     api.speak('Moss','You get four planks out of one cedar log.');
     return
   }
   api.speak('Moss',show,'How do I make them?',()=>{
     if(log())api.speak('Moss','Grab that log next to me. Break it, pick it up, then open your inventory.')
     else api.note('Use a cedar log to make planks in your inventory.',3)
   })
 }
 function update(dt,t,p,yaw,pitch,contact){
   const q=root.position;
   let y=floor(q.y);
   while(y>0&&!get(bench.x,y-1,bench.z-1))y--;
   while(get(bench.x,y,bench.z-1))y++;
   q.y=y;contact(q,.95);
   const dx=p.x-x,dz=p.z-z,range=hypot(dx,dz),voice=api.mouth('Moss');
   const attention=clamp((6.5-range)*.66),watch=attention*atan2(dx,dz);
   display.visible=log()&&y===bench.y&&!get(bench.x,bench.y+1,bench.z);
   const start=lesson;
   lesson=display.visible&&api.spokenLine===show?api.spokenTime('Moss'):-1;
   if(start<2.34&&lesson>=2.34&&range<5)api.foley('wood',.27);
   // Leave the four planks out while the question is still on screen.
   const spread=api.spokenLine!==show?0:lesson<0?1:ease((lesson-1.68)*2.3);
   showing=api.reduced?+(spread>.5):showing+(spread-showing)*(1-exp(-dt*13));
   if(display.visible)for(let i=0;i<4;i++){
     const part=planks[i];
     part.position.z=i*.202*showing;
     part.position.y=.03+i*.063*(1-showing)+(api.reduced?0:i*.025*sin(PI*showing))
   }
   const weight=1-exp(-dt*8);
   turn+=((display.visible?max(-.24,min(.24,watch))*(1-showing):watch)-turn)*weight;
   root.rotation.y=PI+turn;
   const work=display.visible?clamp((3.65-abs(lesson-3.26))*1.6):0;
   reach+=((display.visible?max(.26*(1-attention),work):0)-reach)*weight;
   head.rotation.y+=(max(-.96,min(.96,watch-turn))*(1-.81*reach)-head.rotation.y)*weight;
   const tilt=-.35*(1-attention)-.46*reach+atan2(p.y+1.59-y-1.57,max(.68,range))*attention;
   head.rotation.x+=(max(-.64,min(.45,tilt))+.048*voice-head.rotation.x)*weight;
   const idle=api.reduced?0:.02*sin(t*2.817);
   for(let i=0;i<2;i++){
     const arm=arms[i];
     arm.rotation.x=.097+idle+reach*(1.17+.13*showing)+voice*.062;
     arm.rotation.z=(i?-1:1)*(.064+.028*reach)
   }
   mouth.scale.y=.016+.066*voice;
   lids.visible=!api.reduced&&(t+.19*sin(t*1.82))%4.14<.11;
   // Keep block outlines when the player looks down at the stump.
   const facing=sin(yaw)*dx+cos(yaw)*dz;
   return range<3.9&&abs(p.y-y)<2.4&&facing>.88*range&&pitch>-.32&&canReach(x,y+1.45,z)
 }
 function obstructs(p,dx,dz,r){
   const u=p.x-x,v=p.z-z,y=root.position.y;
   return p.y<y+1.77&&p.y+1.56>y&&u*dx+v*dz<0&&(u+dx)**2+(v+dz)**2<(r+.36)**2
 }
 function occupied(i,j,k){
   return i===bench.x&&k===bench.z-1&&j>=root.position.y&&j<root.position.y+2
 }
 return {talk,update,obstructs,occupied,position:root.position}
}
