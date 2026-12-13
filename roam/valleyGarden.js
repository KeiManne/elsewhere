// Fine timber work, planted borders and the tea service share the voxel grid.
// Rebuild only after an edit. No trim survives the loss of its support.
export function garden(T,scene,api,get,liquid){
 const {floor,sin,cos,PI,min,max,hypot}=Math;
 const cube=new T.BoxGeometry(),paint=new T.MeshLambertMaterial(),dummy=new T.Object3D(),tint=new T.Color();
 function batch(n,parent=scene){
   const m=new T.InstancedMesh(cube,paint,n);
   m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;parent.add(m);return m
 }
 const woods=batch(1800),beds=batch(8200),blossoms=batch(225);
 const brass=0xeeb14c,ink=0x34202a,timber=0x733822,red=0xc2391c,cream=0xffecc0,tea=0x37694d;
 let group=woods;
 function box(x,y,z,w,h,d,c,turn=0,tilt=0){
   if(group.count===group.instanceMatrix.count)return;
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,turn,tilt);dummy.updateMatrix();
   group.setMatrixAt(group.count,dummy.matrix);group.setColorAt(group.count++,tint.set(c))
 }
 // The far dunes continue past the last editable row. These shapes are
 // behind the hand-off plane and are clipped in the desert's preview.
 function hills(){
   for(let x=-57;x<=57;x+=3){
     const tall=8+floor(4*sin(x*.17)+2*cos(x*.43)+8*sin(x*.087)**2);
     box(x,1,54,3,9,28,0xe8a55d);
     for(let i=0;i<3;i++)box(x,tall*.5-i,66-i*6,3,max(1,tall-2*i),9,[0x965338,0xcd7945,0xed9e51][i])
   }
 }
 function joinery(){
   group=woods;group.count=0;hills();
   for(const [cx,cz,l] of [[0,5,5],[-19,6,7]])for(let z=cz-l;z<=cz+l;z++){
     for(const side of [-2,2]){
       const x=cx+side;
       if(get(x,6,z)===4){
         box(x+.5,6.96,z+.5,1.052,.111,.997,0x792822);
         box(x+.5,6.76,z+.5,1.018,.032,.995,brass)
       }else if(get(x,7,z)===11){
         for(const [y,w,h,c] of [[6.16,1.04,.28,ink],[6.32,1.04,.046,brass],[7.81,1.075,.12,timber],[7.94,1.1,.083,brass]])
           box(x+.5,y,z+.5,w,h,w,c);
         if(get(x,9,z)===8){
           box(x+.5,9.08,z+.5,1.26,.17,1.26,ink);
           box(x+.5,10,z+.5,.63,.13,.63,timber);
           box(x+.5,10.14,z+.5,.26,.21,.26,brass)
         }
       }
       if(get(x-Math.sign(side),5,z)===2){
         for(const k of [.22,.79])box(x+.5-Math.sign(side)*.68,6.005,z+k,.056,.012,.056,ink)
       }
     }
   }
   for(const x of [-3,3]){
     if(get(x,8,-6)===4)for(const y of [8,8.17])box(x+.5,y,-5.5,1.06,.071,1.06,brass);
     if(get(x,10,-6)===4){
       box(x+.5,10.81,-5.5,1.4,.23,1.46,timber);
       box(x+.5,10.97,-5.5,1.72,.088,1.73,brass)
     }
   }
   // Rails and laths are pinned to the beams of the two cottages.
   for(const sign of [-1,1]){
     const cx=sign*12,cz=sign>0?24:26;
     if(get(cx+sign,6,cz+2)===9&&!get(cx+sign,7,cz+2))
       box(cx+sign+.5,7.049,cz+2.5,.68,.119,.77,cream);
     for(let x=cx-1;x<=cx+1;x++)if(get(x,6,cz+2)===4){
       box(x+.5,7.012,cz+2.5,.99,.038,.82,red);
       for(const u of [.21,.79])box(x+.5,7.034,cz+2+u,.99,.018,.046,brass)
     }
     for(const k of [-3,3])for(let x=cx-1;x<=cx+1;x++){
       if(get(x,9,cz+k)!==4||get(x,6,cz+k)!==2)continue;
       for(const u of [.08,.54])box(x+u,8,cz+k+.5,.085,2,.12,timber);
       for(const h of [7.46,8.57])box(x+.5,h,cz+k+.5,1,.062,.12,timber)
     }
   }
   for(const x of [10,20])for(const z of [-16,-7]){
     if(get(x,6,z)===11)box(x+.5,6.18,z+.5,1.13,.36,1.13,ink);
     if(get(x,9,z)===11){
       box(x+.5,9.79,z+.5,1.27,.14,1.27,brass);
       box(x+.5,10,z+.5,1.65,.28,1.65,timber)
     }
   }
   for(let x=11;x<=19;x++)if(get(x,10,-17)===4){
     box(x+.5,9.78,-16.44,.96,.48,.15,x%2?red:timber);
     box(x+.5,9.57,-16.44,.96,.069,.17,brass);
     if(x%2)for(const k of [-1,1])box(x+.5+k*.18,9.19,-16.44,.048,.75,.048,brass)
   }
   for(const z of [-14,-11])for(const x of [13,15,17])if(get(x,5,z)===2&&!get(x,6,z)){
     box(x+.5,6.04,z+.5,.92,.09,.82,ink);
     box(x+.5,6.099,z+.5,.89,.074,.78,red);
     for(const side of [-1,1])box(x+.5+side*.32,6.14,z+.5,.03,.014,.76,brass)
   }
   for(let x=13;x<18;x++)for(const z of [-13,-12])if(get(x,6,z)===2){
     box(x+.5,6.93,z+.5,.999,.104,1.04,timber);
     box(x+.5,6.832,z+.5,.998,.037,1.03,brass)
   }
   if(get(7,5,-10)===7&&!get(7,6,-10)){
     for(const s of [-1,1]){
       box(7.5+s*.43,6.009,-9.5,.046,.025,.907,brass);
       box(7.5,6.009,-9.5+s*.43,.907,.025,.046,brass)
     }
   }
   // The post keeps its hinge, brass trim and raised flag until a delivery.
   box(.5,8.047,-11.5,1.085,.108,1.085,timber);
   box(.5,7.94,-11.5,1.021,.05,1.021,brass);
   box(.5,7.11,-10.989,.827,.087,.057,timber);
   box(.5,7.093,-10.951,.32,.043,.045,brass);
   group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
 }
 const debris=[];
 function plants(){
   group=beds;group.count=0;debris.length=0;
   let m=143;
   const next=()=>((m=Math.imul(1664525,m)+1013904223>>>0)/4294967296);
   const colours=[0xff8137,0xffca34,0xfff8d6,0xe64931,0xcd9bea];
   for(let n=0;n<142;n++){
     const u=n<33?(n%2?1:-1)*(2.9+next()*3.7)+.5:next()*53-26;
     const v=n<33?11+next()*14:next()*55-24;
     const hue=colours[n%colours.length];
     for(let j=0;j<7;j++){
       const x=u+next()*2-1,z=v+next()*2-1,ix=floor(x),iz=floor(z),size=.17+next()*.28,a=next()*PI;
       let y=5;while(get(ix,y,iz))y++;
       if(get(ix,y-1,iz)!==1||get(ix,y,iz))continue;
       box(x,y+size/2,z,.034,size,.034,0x497832);
       box(x+.057,y+size*.45,z,.154,.047,.07,0x639031,0,.44);
       box(x-.056,y+size*.32,z,.14,.04,.08,0x497832,0,-.62);
       box(x,y+size,z,.214,.09,.112,hue,a);
       box(x,y+size,z,.115,.1,.2,hue,a);
       box(x,y+size+.05,z,.068,.042,.068,brass,a)
     }
   }
   for(let x=-24;x<=24;x++)for(let z=-21;z<=26;z++){
     let y=5;while(get(x,y,z))y++;
     if(y<6||x===2&&z===12)continue;
     const b=get(x,y-1,z);
     if((b===1||b===3)&&(liquid(x-1,z)||liquid(x+1,z)||liquid(x,z-1)||liquid(x,z+1))){
       for(let j=0;j<5;j++){
         const h=.24+next()*.47;
         box(x+next(),y+h*.45,z+next(),.057,h,.071,j%2?0x91b52e:0x538536,0,(next()-.5)*.49)
       }
     }
     if(y>10)continue;
     let canopy=y+1;while(canopy<y+10&&!get(x,canopy,z))canopy++;
     if(get(x,canopy,z)!==5)continue;
     for(let i=0;i<2;i++)box(x+next(),y+.012,z+next(),.11,.019,.075,i?0xf9afae:0xf4889e,next()*PI);
     if(debris.length<blossoms.instanceMatrix.count&&next()<.55)debris.push([x+next(),y,z+next(),canopy-y,next()])
   }
   group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
 }
 function rebuild(){joinery();plants();last=undefined}
 const flag=batch(3),pot=batch(12),tray=batch(16),steam=batch(9);
 group=flag;flag.position.set(1.04,7.48,-11.46);
 box(0,.41,0,.08,.91,.08,brass);
 box(0,.74,.18,.103,.245,.39,red);
 box(0,.74,.32,.112,.13,.11,cream);
 group=pot;
 box(0,.173,0,.41,.29,.36,tea);
 box(0,.34,0,.345,.068,.29,cream);
 box(0,.406,0,.12,.064,.12,brass);
 box(-.26,.233,0,.24,.096,.112,tea,0,-.55);
 box(-.358,.31,0,.088,.104,.115,brass);
 for(const h of [.092,.267])box(.254,h,0,.183,.055,.067,brass);
 box(.335,.18,0,.052,.18,.07,brass);
 for(const side of [-1,1])box(-.21,.078,side*.16,.171,.068,.081,brass);
 group=tray;
 box(13.89,7.018,-11.5,1.52,.036,.67,ink);
 box(14.186,7.11,-11.51,.46,.15,.405,timber);
 for(const side of [-1,1]){
   box(13.92,7.154,-11.51+side*.223,.064,.24,.061,brass);
   box(13.92,7.26,-11.51+side*.223,.091,.091,.111,timber);
   box(13.92,7.26,-11.51+side*.289,.058,.058,.021,brass)
 }
 box(13.69,7.073,-11.5,.391,.057,.38,red);
 box(13.69,7.164,-11.5,.242,.171,.242,cream);
 box(13.69,7.22,-11.5,.246,.026,.246,0x39516d);
 box(13.69,7.251,-11.5,.188,.013,.188,0x985319);
 // A pressed flower slips from the envelope when the letter comes out.
 const flower=batch(5);
 group=flower;
 for(const s of [-1,1]){
   box(s*.064,0,0,.085,.105,.024,0xf87ca7);
   box(0,s*.063,0,.104,.09,.019,0xffbad7)
 }
 box(0,0,.013,.059,.061,.033,brass);
 let serve=0,mail=api.has('valley-letter'),fall=0,last;
 function table(p){
   return tray.visible&&hypot(p.x-13.86,p.y-6,p.z+11.5)<2.4
 }
 function pour(){
   if(serve>0||!tray.visible)return;
   serve=1.34;api.foley('pour',.63)
 }
 function letter(){if(!mail)fall=1.2;mail=true}
 function update(dt,t){
   fall=max(0,fall-dt);
   flower.visible=fall>0&&!api.reduced;
   if(flower.visible){
     const f=1-fall/1.2;
     flower.position.set(.5+.3*sin(f*5),7.14-f*f,.69*f-10.86);
     flower.rotation.set(-f*1.24,0,f*4)
   }
   const lowered=mail?-1.49:0;
   flag.rotation.x+=(lowered-flag.rotation.x)*(api.reduced||!dt?1:1-Math.exp(-10*dt));
   tray.visible=pot.visible=[13,14].every(x=>get(x,6,-12)===2&&!get(x,7,-12));
   const k=serve>0?min(1,serve*3,(1.34-serve)*4):0,u=k*k*(3-2*k);
   if(serve>0&&serve<=dt)api.foley('glass',.46);
   serve=max(0,serve-dt);
   // Keep the brass journals centred in the two bearings throughout the pour.
   pot.rotation.z=u*.72;
   pot.position.set(.265,-.078,0).applyQuaternion(pot.quaternion);
   pot.position.x+=13.92;pot.position.y+=7.26;pot.position.z=-11.51;
   group=steam;group.count=0;
   if(tray.visible){
     if(u>.91)box(13.694,7.306,-11.5,.044,.113,.045,0xd78b3d);
     for(let i=0;i<5;i++){
       const rise=(t*.7+i*.2)%1;
       box(13.69+sin(6*rise+2*t)*.054,7.29+rise*.42,-11.5,.032,.036,.031,0xf3e6d8)
     }
     group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
   }
   if(t===last)return;
   last=t;group=blossoms;group.count=0;
   for(const [x,y,z,span,phase] of debris){
     const gust=sin(.9*t+x*.4+z*.19);
     const altitude=(phase*span-t*.74+10000)%span;
     box(x+gust*.49,y+altitude,z+.33*cos(t+phase*6),.116,.024,.077,phase>.5?0xffb2c5:0xffdae1,phase*6+t*.63,gust+t*1.61)
   }
   if(group.count)group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
 }
 rebuild();
 return {update,rebuild,table,pour,letter}
}
