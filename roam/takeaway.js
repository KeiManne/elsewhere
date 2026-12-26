import {grip} from './cityGags.js';
import {coffee} from './encounters.js';
const {sin,min,max,exp}=Math;
function ease(a,b,t){
 const u=min(1,max(0,(t-a)/(b-a)));
 return u*u*(3-2*u)
}

// The same cup goes from her walking hand to the close-up. The Y stays
// crossed out on this paper cup. The next one is her own enamel mug.
export function takeaway(T,actor,api){
 const hold=grip(T,actor);
 const paper=document.createElement('canvas');
 paper.width=512;paper.height=256;
 const c=paper.getContext('2d'),skin=new T.CanvasTexture(paper);skin.userData.keepCanvas=true;
 skin.colorSpace=T.SRGBColorSpace;skin.anisotropy=4;
 const coffeeCup=new T.Mesh(new T.CylinderGeometry(.064,.046,.178,30),new T.MeshStandardMaterial({map:skin,roughness:.64}));
 const lid=new T.MeshStandardMaterial({color:0x4c1f23,roughness:.38});
 function part(root,material,top,base,h,y){
   const piece=new T.Mesh(new T.CylinderGeometry(top,base,h,24),material);
   piece.position.y=y;piece.castShadow=piece.receiveShadow=true;root.add(piece);
   return piece
 }
 actor.root.add(coffeeCup);coffeeCup.receiveShadow=coffeeCup.castShadow=true;
 part(coffeeCup,lid,.061,.067,.018,.097);
 part(coffeeCup,lid,.068,.068,.006,.091);
 part(coffeeCup,lid,.052,.055,.006,.108);
 const metal=new T.MeshStandardMaterial({color:0xead492,roughness:.32,metalness:.53});
 const pen=part(actor.root,lid,.009,.009,.17,0);
 pen.geometry.translate(0,.096,0);
 part(pen,metal,.009,.002,.014,.008);
 part(pen,metal,.0095,.0095,.008,.149);
 pen.visible=false;
 let ink=-1;
 function label(step){
   if(step===ink)return;
   ink=step;
   const own=ink===6;
   c.fillStyle=own?'#1b6668':'#fff1d2';c.fillRect(0,0,512,256);
   c.fillStyle=own?'#edb972':'#b04423';
   for(const y of [11,22,205,218])c.fillRect(0,y,512,y===205?8:4);
   c.lineWidth=11;c.lineCap=c.lineJoin='round';c.strokeStyle=own?'#fff5c9':'#231524';
   function stroke(x,y,...path){
     c.beginPath();c.moveTo(x,y);
     for(let i=0;i<path.length;i+=2)c.lineTo(path[i],path[i+1]);
     c.stroke()
   }
   stroke(182,158,187,76,202,124,222,71,219,153);
   stroke(231,158,254,77,267,154);stroke(239,132,264,130);
   if(!own)stroke(277,77,293,110,313,72,293,110,288,150);
   if(ink>0&&!own){
     c.lineWidth=8;c.strokeStyle='#b72c1a';
     stroke(271,127,310,106);if(ink>1)stroke(271,138,309,117)
   }
   if(ink>2){
     const e=own?286:321;
     c.strokeStyle=own?'#fff5c9':'#271758';
     stroke(e+5,79,e-4,154);
     if(ink>3)stroke(e+4,79,e+33,75);
     if(ink>4){stroke(e,114,e+24,112);stroke(e-4,154,e+29,151)}
   }
   skin.needsUpdate=true
 }
 const known=()=>api.storage.getItem('km.mae.cup')==='1';
 let own=known(),lift=0,glance=0,dip=0,correcting=false;
 label(own?6:0);
 function offer(){
   own=known();
   if(own)api.speak('Mae',coffee.again);
   else api.speak('Mae',coffee.first,'Lend her a pen',()=>api.speak('Mae',coffee.thanks))
 }
 function pose(dt,t){
   const talk=api.spokenLine,s=api.spokenTime('Mae'),reply=talk===coffee.thanks;
   const show=reply||talk===coffee.first||talk===coffee.again;
   if(correcting&&!reply)label(known()?5:0);
   correcting=reply;
   coffeeCup.visible=actor.root.visible&&!actor.fright&&!actor.down;
   pen.visible=false;
   const right=actor.limbs[1];
   right.wrist.quaternion.identity();right.fingers.rotation.z=-.19;
   if(!coffeeCup.visible){actor.limbs[0].wrist.quaternion.identity();actor.limbs[0].fingers.rotation.z=.19;return}
   const reduced=actor.reduced;
   const look=reply?1-ease(1.68,2.43,s):own?ease(1.35,1.94,s)*(1-ease(3.1,3.7,s)):ease(1.5,2.13,s)*(1-ease(3.08,3.78,s));
   glance+=((show?look:0)-glance)*(1-exp(-dt*12));
   const raise=reply?1:own?ease(1.36,2.23,s):s<0?1:ease(1.5,2.65,s);
   lift+=((show?raise:0)-lift)*(1-exp(-dt*7));
   dip+=((reply?1:0)-dip)*(1-exp(-dt*9));
   const w=reduced?.85:lift;
   const x=-.145+.085*w,y=1.222+.241*w+.052*w*(1-dip)+(reduced?0:.009*sin(t*4.5)),z=-.284-.051*w;
   coffeeCup.position.set(x,y,z);coffeeCup.rotation.set(-.035,-.45*w,.021-.113*w);
   hold(-1,x-.076,y-.02,z);
   if(reply){
     const draw=ease(.32,1.55,s),writing=ease(0,.36,s)*(1-ease(1.62,2.38,s));
     const stroke=reduced?5:min(5,Math.floor(5.7*draw));
     if(stroke>ink)api.foley('marker',.94,.22);
     label(stroke);
     if(!reduced&&writing>.01){
       pen.visible=true;
       pen.rotation.z=-1.05-.13*sin(28*s);
       pen.position.set(x+.179*(1-writing)+.006-.028*draw,y-.252*(1-writing)+.022*sin(draw*10*Math.PI),z-.065);
       hold(1,pen.position.x+.093,pen.position.y+.041,pen.position.z-.016,writing)
     }
   }else if(own)label(6)
 }
 return {offer,pose,get glance(){return glance}}
}
