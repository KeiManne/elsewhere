// Fine timber work, planted borders and the tea service share the voxel grid.
// Rebuild only after an edit. No trim survives the loss of its support.
import {padDepth} from './pond.js';
export function garden(T,scene,api,get,liquid,camera){
 const {floor,sin,cos,PI,min,max,hypot}=Math;
 const cube=new T.BoxGeometry(),paint=new T.MeshLambertMaterial(),dummy=new T.Object3D(),tint=new T.Color();
 function batch(n,parent=scene){
   const m=new T.InstancedMesh(cube,paint,n);
   m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.count=0;parent.add(m);return m
 }
 const woods=batch(1800),beds=batch(12400),blossoms=batch(225);
 const brass=0xeeb14c,ink=0x34202a,timber=0x733822,red=0xc2391c,cream=0xffecc0,tea=0x37694d;
 let group=woods;
 function box(x,y,z,w,h,d,c,turn=0,tilt=0){
   if(group.count===group.instanceMatrix.count)return;
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,turn,tilt);dummy.updateMatrix();
   group.setMatrixAt(group.count,dummy.matrix);group.setColorAt(group.count++,tint.set(c))
 }
 function joinery(){
   group=woods;group.count=0;
   // Paper lanterns mark the last open passage to the sand. Every
   // bracket, roof batten and shade is attached to an editable block.
   for(const s of [-1,1]){
     const post=7*s;
     for(let y=6;y<=10;y++){
       if(get(post,y,30)!==(y===6?8:11))continue;
       for(const h of [.08,.94])box(post+.5,y+h,30.5,1.08,.09,1.07,y===6?ink:timber);
       if(y===10)box(post+.5,10.77,30.5,2.16,.22,1.42,red)
     }
     const x=5*s;
     if(get(x,9,30)===6){
       for(const y of [9.05,9.91])box(x+.5,y,30.5,1.081,.139,1.104,ink);
       for(const k of [-.474,.474])for(const l of [-.478,.478])box(x+.5+k,9.5,30.5+l,.072,.88,.074,timber);
       for(const y of [9.32,9.69])box(x+.5,y,30.5,1.037,.036,1.048,red);
       box(x+.5,8.93,30.5,.183,.14,.183,brass);
       box(x+.5,8.73,30.5,.056,.34,.064,red)
     }
   }
   for(let x=-9;x<=9;x++){
     if(get(x,11,30)!==4)continue;
     box(x+.5,11.14,30.5,1,.103,1.1,ink);
     box(x+.5,11.793,30.5,1,.052,1.09,brass);
     if(get(x,12,30)!==8)continue;
     for(const z of [29.53,31.47])box(x+.5,12.17,z,1,.22,1.17,0x343445);
     for(let k=0;k<3;k++)box(x+.168+k*.333,12.43,30.5,.21,.5,2.43,0x46556a)
   }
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
     if(get(x,6,10)===6){
       for(const h of [6.05,6.92])box(x+.5,h,10.5,1.069,.11,1.069,timber);
       for(const u of [.04,.96])for(const v of [.04,.96])box(x+u,6.5,10+v,.103,.84,.103,timber);
       box(x+.5,6.49,10.5,1.028,.04,1.028,brass);
       box(x+.5,7,10.5,1.14,.062,1.14,ink)
     }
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
   // The tea room has open shutters facing the garden. A tile can be
   // taken off the roof without leaving a floating ridge or window.
   for(let x=9;x<=21;x++)for(let z=-17;z<=-6;z++){
     const e=min(x-9,21-x,z+17,-6-z),y=11+min(3,e);
     if(get(x,y,z)!==8)continue;
     for(const u of [.13,.64])box(x+u,y+1.037,z+.5,.11,.088,.999,0x39475b);
     if(e===0){
       if(z===-17||z===-6){
         box(x+.5,y+.07,z+.5,1,.16,1.23,ink);
         box(x+.5,y+.17,z+.5,1,.039,1.24,brass)
       }
       if(x===9||x===21){
         box(x+.5,y+.07,z+.5,1.24,.16,1,ink);
         box(x+.5,y+.17,z+.5,1.25,.039,1,brass)
       }
     }
     if((e<3||x%3===0)&&get(x,y-1,z)===0)box(x+.5,y-.082,z+.5,.16,.164,1,timber)
   }
   for(const z of [-17,-6])for(let x=10;x<=20;x++)if(get(x,10,z)===4){
     box(x+.5,10.174,z+.5,1,.173,1.1,timber);
     box(x+.5,10.08,z+.5,1,.032,1.113,brass);
     if(x%3===0)box(x+.5,9.883,z+.5,.36,.22,1.4,red)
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
     box(x+.5,6.832,z+.5,.998,.037,1.03,brass);
     if(x===13||x===17){
       box(x+.5,6.391,z+.5,1.018,.765,1.018,timber);
       box(x+.5,6.62,z+.5,1.026,.13,1.023,ink);
       box(x+.5,6.393,z+.5,1.032,.08,.17,brass)
     }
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
 // Scatter along the exposed edges of the actual leaves. The coordinate
 // seed keeps a new hole from moving petals on the far side of the valley.
 const fringe=batch(5600),wind={value:0};
 fringe.material=paint.clone();
 fringe.material.onBeforeCompile=s=>{
   s.uniforms.gust=wind;
   s.vertexShader='uniform float gust;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 q=instanceMatrix[3].xyz;
     float pulse=sin(gust*1.71+q.x*.81+q.z*.21);
     transformed.x+=.042*pulse/max(.05,length(instanceMatrix[0].xyz));
     transformed.y+=.018*pulse/max(.05,length(instanceMatrix[1].xyz));`);
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*vec3(.29,.221,.195);
     #include <opaque_fragment>`)
 };
 function fringeLeaves(){
   group=fringe;group.count=0;
   const blush=[0xffc4ba,0xc64365,0xff8d9e,0xffafbf,0xffdfcf,0xf86d89];
   for(let x=-22;x<=22;x++)for(let z=-21;z<=27;z++)for(let y=7;y<=19;y++){
     if(get(x,y,z)!==5)continue;
     let n=(x*73856093^z*19349663^y*83492791)>>>0;
     const next=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
     const below=!get(x,y-1,z);
     for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]){
       if(dx||dz){if(get(x+dx,y,z+dz))continue}
       else if(!below||next()<.55)continue;
       const cx=x+.5+dx*.478+(dx?0:next()*.69-.345);
       const cz=z+.5+dz*.478+(dz?0:next()*.69-.345);
       const cy=y+(dx||dz?next()*.78+.04:-.017),spread=.5+next()*.73;
       box(cx,cy,cz,.44*spread,.238*spread,.414*spread,blush[floor(next()*6)],0,(next()-.5)*.32);
       box(cx+.125,cy-.045,cz-.117,.21,.163,.226,blush[floor(next()*6)]);
       if(!below||next()>.24)continue;
       const len=2+floor(next()*4);
       for(let k=0;k<len;k++){
         const w=.214-.022*k;
         box(cx+.037*sin(k),cy-.14*(k+1),cz+.063*cos(k),w,.168,w,blush[(k+2)%6])
       }
     }
   }
   group.instanceMatrix.needsUpdate=true;
   if(group.count)group.instanceColor.needsUpdate=true
 }
 // The bow wave pushes the nearest leaves under. Keep the flowers attached
 // and only upload this small batch while a swimmer disturbs the surface.
 const debris=[],pads=[],floating=batch(480);
 const stems=[],bent=beds.instanceMatrix;
 bent.setUsage(T.DynamicDrawUsage);
 let upright;
 function stem(x,y,z,pieces){
   stems.push({x,y,z,first:(group.count-pieces)*16,last:group.count*16,bx:0,bz:0})
 }
 // Bend the whole flower about the soil, including its shadow. Touch only
 // the nearby ranges of the existing instance buffer, never rebuild a bed.
 function partGrass(p,dt){
   if(!dt)return;
   let changed=false;
   for(const s of stems){
     const x=s.x-p.x,z=s.z-p.z;
     const close=!api.reduced&&p.y<s.y+.34&&p.y>s.y-1.38&&x*x+z*z<.38;
     if(!close&&!s.bx&&!s.bz)continue;
     const r=close?max(.07,hypot(x,z)):1;
     const push=close?.86*(1-r/.62)**2*(1+2*r/.62)/r:0;
     const ease=1-Math.exp(-dt*(close?19:5.6));
     let bx=s.bx+(x*push-s.bx)*ease,bz=s.bz+(z*push-s.bz)*ease;
     if(!close&&bx*bx+bz*bz<.000024)bx=bz=0;
     if(close&&Math.abs(s.bx-bx)+Math.abs(s.bz-bz)<.0001)continue;
     s.bx=bx;s.bz=bz;
     const sink=1-Math.sqrt(max(0,1-bx*bx-bz*bz));
     for(let j=s.first;j<s.last;j+=4){
       const dy=upright[j+1]-(j%16===12?s.y:0);
       bent.array[j]=upright[j]+bx*dy;
       bent.array[j+1]=upright[j+1]-sink*dy;
       bent.array[j+2]=upright[j+2]+bz*dy
     }
     if(bent.updateRanges.length===64){
       bent.clearUpdateRanges();bent.addUpdateRange(0,beds.count*16)
     }else if(bent.updateRanges[0]?.count!==beds.count*16)bent.addUpdateRange(s.first,s.last-s.first);
     changed=true
   }
   if(changed)bent.needsUpdate=true
 }
 function floatPads(force=false,p,rings){
   let changed=force;
   if(p)for(const pad of pads){
     const dip=api.reduced?0:padDepth(pad.x,pad.z,p,rings,5.74);
     if(Math.abs(dip-pad.dip)>.001){pad.dip=dip;changed=true}
   }
   if(!changed)return;
   group=floating;group.count=0;
   for(const {x,z,dip,bud} of pads){
     box(x,5.752-dip,z,.34,.022,.188,0x54843d);
     box(x-.051,5.754-dip,z,.178,.026,.311,0x719f3b);
     if(bud){
       box(x,5.794-dip,z,.157,.085,.083,0xffcae1);
       box(x,5.797-dip,z,.082,.077,.169,0xff97b2);
       box(x,5.841-dip,z,.069,.034,.064,brass)
     }
   }
   group.instanceMatrix.needsUpdate=true;
   if(force&&group.count)group.instanceColor.needsUpdate=true
 }
 // Leave the cart sleepers and both halves of the village lift clear.
 const reserved=(x,z)=>x>-11&&x<-4&&Math.abs(z-17.5)<.65||Math.abs(x+3)<1.14&&Math.abs(z-20)<1.14;
 function plants(){
   group=beds;group.count=0;debris.length=pads.length=stems.length=0;
   let m=143;
   const next=()=>((m=Math.imul(1664525,m)+1013904223>>>0)/4294967296);
   const colours=[0xff8137,0xffca34,0xfff8d6,0xe64931,0xcd9bea];
   for(let n=0;n<142;n++){
     const u=n<33?(n%2?1:-1)*(2.9+next()*3.7)+.5:next()*53-26;
     const v=n<33?11+next()*14:next()*55-24;
     const hue=colours[n%colours.length];
     for(let j=0;j<7;j++){
       const x=u+next()*2-1,z=v+next()*2-1,ix=floor(x),iz=floor(z),bud=.17+next()*.28,a=next()*PI;
       let y=5;while(get(ix,y,iz))y++;
       if(get(ix,y-1,iz)!==1||get(ix,y,iz)||reserved(x,z))continue;
       // Keep the waterline and floating pickups visible between the flowers.
       const size=liquid(ix-1,iz)||liquid(ix+1,iz)||liquid(ix,iz-1)||liquid(ix,iz+1)?bud*.51:bud;
       box(x,y+size/2,z,.034,size,.034,0x497832);
       box(x+.057,y+size*.45,z,.154,.047,.07,0x639031,0,.44);
       box(x-.056,y+size*.32,z,.14,.04,.08,0x497832,0,-.62);
       box(x,y+size,z,.214,.09,.112,hue,a);
       box(x,y+size,z,.115,.1,.2,hue,a);
       box(x,y+size+.05,z,.068,.042,.068,brass,a);
       stem(x,y,z,6)
     }
   }
   for(let x=-24;x<=24;x++)for(let z=-21;z<=26;z++){
     m=(x*73856093^z*19349663^317)>>>0;
     if(liquid(x,z)&&!get(x,4,z)){
       let bottom=4;while(bottom>0&&!get(x,bottom-1,z))bottom--;
       for(let i=0;i<3;i++){
         const a=.15+.7*next(),d=.15+.7*next(),h=.05+next()*.118;
         box(x+a,bottom+h*.47,z+d,.21,h,.187,i%2?0x43696b:0x8ab39c,next()*PI)
       }
       if(next()<.4){
         const cx=x+.29+next()*.42,cz=z+.27+next()*.46;
         for(let i=-1;i<=1;i++){
           const h=.18+.36*next();
           box(cx+i*.093,bottom+.46*h,cz+.07*i,.058,h,.085,i===1?0x3f926d:0x216856,0,-.35*i)
         }
       }
       if(!get(x,5,z)&&next()<.16){
         const u=x+.18+next()*.64,v=z+.18+next()*.64;
         pads.push({x:u,z:v,bud:next()<.34,dip:0});
       }
     }
     let y=5;while(get(x,y,z))y++;
     if(y<6||x===2&&z===12||reserved(x+.5,z+.5))continue;
     const b=get(x,y-1,z);
     if((b===1||b===3)&&(liquid(x-1,z)||liquid(x+1,z)||liquid(x,z-1)||liquid(x,z+1))){
       for(let j=0;j<5;j++){
         const h=(.22+next()*.46)*(b===1?.51:1);
         const a=x+next(),d=z+next();
         box(a,y+h*.45,d,.057,h,.071,j%2?0x91b52e:0x538536,0,(next()-.5)*.49);
         stem(a,y,d,1)
       }
     }
     if(y>10)continue;
     if(b===1&&next()<.71){
       const a=x+.12+next()*.76,d=z+.12+next()*.76,h=.09+next()*.19;
       box(a,y+h*.45,d,.038,h,.051,0x6f9f35,0,.46);
       box(a+.085,y+h*.57,d,.046,h*1.17,.053,0x9bb63e,0,-.36);
       box(a+.013,y+h*.374,d-.063,.061,h*.78,.036,0x456e2e,.61,.15);
       stem(a,y,d,3)
     }
     m=(x*19349663^z*73856093^191)>>>0;
     let canopy=y+1;while(canopy<y+10&&!get(x,canopy,z))canopy++;
     if(get(x,canopy,z)!==5)continue;
     for(let i=0;i<2;i++)box(x+next(),y+.012,z+next(),.11,.019,.075,i?0xf9afae:0xf4889e,next()*PI);
     if(debris.length<blossoms.instanceMatrix.count&&next()<.55)debris.push([x+next(),y,z+next(),canopy-y,next()])
   }
   group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true;
   upright=bent.array.slice(0,beds.count*16);
   bent.clearUpdateRanges();bent.addUpdateRange(0,beds.count*16);
   floatPads(true)
 }
 function rebuild(x,y,z,previous,value){
   if(y===undefined||Math.abs(x)<=21&&Math.abs(z)<=30&&y>=5&&y<=14)joinery();
   if(y===undefined||y<=19&&Math.abs(x)<=25&&Math.abs(z)<=27)plants();
   if(y===undefined||previous===5||value===5||y>=6&&y<=20&&(
     get(x-1,y,z)===5||get(x+1,y,z)===5||get(x,y+1,z)===5||get(x,y,z-1)===5||get(x,y,z+1)===5))fringeLeaves();
   last=undefined
 }
 const set=new T.Group(),stand=new T.Group();scene.add(stand);stand.add(set);
 stand.position.set(13.91,0,-11.69);stand.rotation.y=-PI/2;
 set.position.set(-13.92,0,11.5);
 const flag=batch(3),pot=batch(16,set),tray=batch(21,set),steam=batch(9,set),cup=batch(10);
 const rest=new T.Vector3(13.91,7.108,-11.92),lip=new T.Vector3();
 const liquidTea=new T.Mesh(new T.BoxGeometry(.196,.016,.196),new T.MeshLambertMaterial({color:0x9d6223}));
 cup.add(liquidTea);
 group=flag;flag.position.set(1.04,7.48,-11.46);
 box(0,.41,0,.08,.91,.08,brass);
 box(0,.74,.18,.103,.245,.39,red);
 box(0,.74,.32,.112,.13,.11,cream);
 group=pot;
 box(0,.173,0,.41,.29,.36,tea);
 for(const y of [.082,.259])box(0,y,0,.415,.02,.369,brass);
 for(const side of [-1,1]){
   box(0,.169,.181*side,.087,.092,.013,cream,0,.78);
   box(0,.169,.194*side,.049,.051,.014,tea,0,.78)
 }
 box(0,.34,0,.345,.068,.29,cream);
 box(0,.406,0,.12,.064,.12,brass);
 box(-.26,.233,0,.24,.096,.112,tea,0,-.55);
 box(-.358,.31,0,.088,.104,.115,brass);
 for(const h of [.092,.267])box(.254,h,0,.183,.055,.067,brass);
 box(.335,.18,0,.052,.18,.07,brass);
 for(const side of [-1,1])box(-.21,.078,side*.16,.171,.068,.081,brass);
 group=tray;
 box(13.89,7.018,-11.5,1.27,.036,.67,ink);
 box(14.186,7.11,-11.51,.46,.15,.405,timber);
 for(const side of [-1,1]){
   box(13.92,7.154,-11.51+side*.223,.064,.24,.061,brass);
   box(13.92,7.26,-11.51+side*.223,.091,.091,.111,timber);
   box(13.92,7.26,-11.51+side*.289,.058,.058,.021,brass)
 }
 box(13.69,7.073,-11.5,.391,.057,.38,red);
 for(const side of [-1,1]){
   box(13.89,7.058,-11.5+side*.315,1.25,.047,.038,red);
   box(13.89,7.085,-11.5+side*.315,1.25,.016,.023,brass)
 }
 // A shallow celadon cup with a real hollow. Only the liquid rises.
 group=cup;
 box(0,.025,0,.222,.05,.222,cream);
 for(const side of [-1,1]){
   box(0,.074,side*.107,.24,.12,.026,cream);
   box(side*.107,.074,0,.026,.12,.193,cream);
   box(0,.115,side*.108,.246,.021,.03,0x39516d);
   box(side*.108,.115,0,.03,.021,.19,0x39516d)
 }
 // A pressed flower slips from the envelope when the letter comes out.
 const flower=batch(5);
 group=flower;
 for(const s of [-1,1]){
   box(s*.064,0,0,.085,.105,.024,0xf87ca7);
   box(0,s*.063,0,.104,.09,.019,0xffbad7)
 }
 box(0,0,.013,.059,.061,.033,brass);
 const teaKey='km.valley.tea';
 let framing=false,raised=0,full=api.storage.getItem(teaKey)==='full',serve=0,sip=0,mail=api.has('valley-letter'),fall=0,last;
 function table(p){
   if(!tray.visible||hypot(p.x-rest.x,p.y-6,p.z-rest.z)>=2.56)return '';
   return full?'Drink tea':'Pour tea'
 }
 function pour(){
   if(serve||sip||!tray.visible)return;
   if(full){sip=1.27;api.foley('tea',.45)}
   else{serve=1.34;framing=true;api.foley('pour',.63)}
 }
 // At arm’s length the spout can sit outside a narrow field of view.
 // Follow the pour only while the player keeps the camera still.
 const frame=new T.Quaternion(),pourAngle=new T.Euler(0,0,0,'YXZ');
 function followPour(input,third,amount){
   if(!framing||!serve||!amount)return;
   if(third||input.x||input.z||input.lookX||input.lookY||input.jump){framing=false;return}
   const u=min(1,(1.34-serve)*3.6,serve*3.2),x=stand.position.x-camera.position.x,z=stand.position.z-camera.position.z;
   const turn=Math.atan2(-x,-z),pitch=Math.atan2(7.32-camera.position.y,hypot(x,z));
   pourAngle.set(pitch,turn,0);
   camera.quaternion.slerp(frame.setFromEuler(pourAngle),amount*u*u*(3-2*u))
 }
 function letter(){if(!mail)fall=1.2;mail=true}
 function update(dt,t,p,rings){
   partGrass(p,dt);
   floatPads(false,p,rings);
   wind.value=t;
   fall=max(0,fall-dt);
   flower.visible=fall>0&&!api.reduced;
   if(flower.visible){
     const f=1-fall/1.2;
     flower.position.set(.5+.3*sin(f*5),7.14-f*f,.69*f-10.86);
     flower.rotation.set(-f*1.24,0,f*4)
   }
   const lowered=mail?-1.49:0;
   flag.rotation.x+=(lowered-flag.rotation.x)*(api.reduced||!dt?1:1-Math.exp(-10*dt));
   tray.visible=pot.visible=cup.visible=[13,14].every(x=>[-13,-12].every(z=>get(x,6,z)===2&&!get(x,7,z)));
   if(!tray.visible)serve=sip=0;
   const k=serve>0?min(1,serve*3,(1.34-serve)*4):0,u=k*k*(3-2*k);
   if(serve>0&&serve<=dt||sip>0&&sip<=dt){
     full=serve>0;api.storage.setItem(teaKey,full?'full':'empty');api.foley('glass',.36)
   }
   const lift=sip>0?min(1,sip*2.9,(1.27-sip)*2.54):0;
   const raise=raised=api.reduced?0:lift*lift*(3-2*lift);
   cup.position.copy(rest);cup.rotation.set(0,0,0);cup.scale.setScalar(1-.25*raise);
   if(raise){
     lip.set(.061,-.122,-.43).applyQuaternion(camera.quaternion).add(camera.position);
     cup.position.lerp(lip,raise);cup.position.y+=.138*sin(raise*PI);
     cup.quaternion.slerp(camera.quaternion,raise);cup.rotateX(.57*raise)
   }
   const fill=full?(sip>0?max(0,min(1,3.3*(sip-.48))):1):serve>0?min(1,max(0,1.78*(1.06-serve))):0;
   liquidTea.visible=fill>0;liquidTea.position.y=.05+.077*fill;
   sip=max(0,sip-dt);
   serve=max(0,serve-dt);
   // Keep the brass journals centred in the two bearings throughout the pour.
   pot.rotation.z=u*.72;
   pot.position.set(.265,-.078,0).applyQuaternion(pot.quaternion);
   pot.position.x+=13.92;pot.position.y+=7.26;pot.position.z=-11.51;
   group=steam;group.count=0;
   if(tray.visible){
     if(u>.91)box(13.694,7.288,-11.5,.036,.141,.036,0xd78b3d);
     for(let i=0;i<5;i++){
       const rise=(t*.7+i*.2)%1;
       const pouring=fill>.16&&!sip;
       box((pouring?13.69:14.16)+sin(6*rise+2*t)*.054,(pouring?7.24:7.61)+rise*.403,-11.5,.028,.032,.029,0xf3e6d8)
     }
     group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
   }
   if(t===last)return;
   last=t;group=blossoms;group.count=0;
   for(const [x,y,z,span,phase] of debris){
     const gust=sin(.9*t+x*.4+z*.19);
     const altitude=(phase*span-t*.74+10000)%span;
     const px=x+gust*.49,py=y+altitude,pz=z+.33*cos(t+phase*6);
     const scale=min(1,max(0,(hypot(px-camera.position.x,py-camera.position.y,pz-camera.position.z)-.44)*1.7));
     if(!scale)continue;
     box(px,py,pz,.116*scale,.024*scale,.077*scale,phase>.5?0xffb2c5:0xffdae1,phase*6+t*.63,gust+t*1.61)
   }
   if(group.count)group.instanceMatrix.needsUpdate=group.instanceColor.needsUpdate=true
 }
 rebuild();
 return {update,rebuild,table,pour,followPour,letter,get sipping(){return raised},get serving(){return serve>0||sip>0}}
}
