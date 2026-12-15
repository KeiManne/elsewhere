// +Z faces into the room. The landing follows the side wall to the skiff.
const {PI,sin,min,max}=Math;
function ease(t){t=min(1,max(0,t));return t*t*(3-2*t)}

// Cloth tells you which side of the verandah is sheltered. Integrate the
// tangent along each loose end so a gust bends it without stretching it.
export function ties(T,frame,x,y,z){
 const n=20;
 const tails=[1.08,.64].map((length,i)=>{
   const g=new T.PlaneGeometry(1,1,n,1);
   const m=new T.MeshStandardMaterial({color:i?0xe5913a:0xba2617,roughness:.81,side:T.DoubleSide});
   const strip=new T.Mesh(g,m);
   strip.position.set(x-.063,y-.018*i,z-.081);
   strip.receiveShadow=strip.castShadow=true;frame.add(strip);
   return {g,length,i}
 });
 function gust(t){
   for(const {g,length,i} of tails){
     let x=0,y=0,z=0;
     const p=g.attributes.position;
     for(let j=0;j<=n;j++){
       const u=j/n,phase=t*9.1-u*7.5+i;
       const twist=.59*sin(phase+.8)*u+.41;
       const w=(i?.026:.049)*(1-u*.26);
       for(let r=0;r<2;r++){
         const edge=(r*2-1)*w;
         p.setXYZ(j+r*(n+1),x,y+Math.cos(twist)*edge,z+sin(twist)*edge)
       }
       const fall=.52+i*.29+.21*sin(4.8*t-3*u)+u*.33*sin(phase);
       const side=.48-.25*u+.25*sin(t*5.2-u*4.7);
       const step=length/n*Math.cos(fall);
       x-=step*Math.cos(side);z-=step*sin(side);y-=length/n*sin(fall)
     }
     p.needsUpdate=true;g.computeVertexNormals()
   }
 }
 gust(0);return gust
}

export function frontSteps(T,frame,leaf,{box,rod,base,timber,glow,light}){
 const trim=0x48271e,cedar=0x9b5632,brass=0xbf8843;
 const oak=(parent,c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,0,0,0,timber,parent);
 const metal=(parent,c,x,y,z,w,h,d)=>box(c,x,y,z,w,h,d,0,0,0,base,parent);
 for(const side of [-1,1]){
   oak(frame,trim,side*.632,1.212,-.124,.112,2.424,.363);
   oak(frame,cedar,side*.65,1.216,.028,.156,2.432,.079);
   oak(frame,trim,side*.587,1.211,.066,.026,2.422,.039);
   oak(frame,0x6f3d25,side*.602,1.209,-.304,.086,2.418,.07)
 }
 oak(frame,trim,0,2.478,-.107,1.49,.124,.397);
 oak(frame,cedar,0,2.477,.057,1.482,.105,.069);
 metal(frame,brass,0,.009,-.122,1.155,.028,.378);
 for(let i=0;i<4;i++)metal(frame,trim,0,.024,-.25+i*.069,1.141,.006,.013);
 for(const y of [.216,1.17,2.145]){
   metal(frame,0x614632,.578,y,-.299,.077,.134,.04);
   rod(brass,.564,y,-.32,.018,.143,.018,0,0,0,base,frame)
 }

 // Oak panels sit in a rebated frame. The two handles share a spindle.
 oak(leaf,trim,-.577,1.205,0,1.147,2.406,.084);
 for(let i=0;i<7;i++)oak(leaf,i%2?0x803d22:0x844327,-.203-i*.125,1.249,.04,.122,2.19,.023);
 for(const x of [-.074,-1.079])oak(leaf,cedar,x,1.209,0,.137,2.4,.125);
 for(const [y,h] of [[.092,.166],[1.089,.185],[2.329,.151]])oak(leaf,cedar,-.577,y,.048,.878,h,.036);
 for(const y of [.18,.992,1.186,2.25])oak(leaf,0xb87744,-.577,y,.054,.87,.037,.044);
 for(const x of [-.155,-.998])oak(leaf,0xa45830,x,1.208,.053,.033,2.135,.033);
 metal(leaf,0x98714b,-.577,.119,.064,1.129,.184,.013);
 metal(leaf,trim,-.577,1.71,.063,.902,.245,.031);
 const lever=new T.Group();lever.position.set(-1.074,1.089,0);leaf.add(lever);
 for(const side of [-1,1]){
   metal(leaf,0x694222,-1.074,1.068,side*.069,.1,.237,.024);
   for(const y of [.977,1.165])rod(brass,-1.074,y,side*.084,.008,.008,.008,PI/2,0,0,base,leaf);
   rod(brass,0,0,side*.117,.026,.088,.026,PI/2,0,0,base,lever);
   rod(0xe9b961,.095,0,side*.156,.021,.223,.021,0,0,PI/2,base,lever)
 }
 metal(frame,0x87633a,-.573,1.089,-.079,.014,.163,.137);
 metal(frame,0x241919,-.564,1.088,-.08,.006,.054,.041);

 // The porch roof is open between the joists. Sun and shadow cut across
 // the boards and the skiff below as the player clears the jamb.
 for(let i=0;i<13;i++)oak(frame,i%3?0x996344:0xab7554,-1.264,-.073,-.42-i*.168,7.47,.12,.163);
 for(let i=0;i<16;i++)oak(frame,trim,2.203-i*.433,2.86,-1.41,.087,.153,2.43);
 oak(frame,0x5f3526,-1.266,2.686,-2.407,7.44,.236,.189);
 for(const x of [1.961,-1.397,-4.691]){
   oak(frame,trim,x,1.294,-2.379,.157,2.61,.152);
   metal(frame,0x56392d,x,.111,-2.379,.178,.21,.177);
   for(const side of [-1,1])box(cedar,x+side*.262,2.334,-2.373,.097,.788,.096,0,0,side*-.754,timber,frame)
 }
 for(let j=0;j<2;j++){
   const y=-.096-.17*j;
   oak(frame,cedar,-5.15-.314*j,y,-1.403,.309,.158,2.297);
   oak(frame,trim,-5.282-.314*j,y+.065,-1.403,.044,.039,2.312)
 }
 // A hood shades the lamp from the north window.
 metal(frame,trim,-.943,1.892,-.344,.25,.702,.154);
 box(0xffdc8b,-.943,1.856,-.469,.167,.441,.112,0,0,0,glow,frame);
 for(const y of [1.58,2.141])metal(frame,0x412920,-.943,y,-.469,.254,.108,.304);
 for(const s of [-1,1])metal(frame,0x412920,-.943+s*.104,1.854,-.522,.037,.497,.053);
 for(const y of [1.934,1.97,1.998])rod(0xab3320,-1.397,y,-2.379,.116,.031,.116,0,0,0,base,frame);
 const gust=ties(T,frame,-1.397,1.968,-2.379);
 // A fluted lantern on the outer upright lights the first step.
 metal(frame,brass,-1.397,1.563,-2.279,.184,.39,.081);
 rod(0xffc576,-1.397,1.567,-2.165,.073,.211,.073,0,0,0,glow,frame);
 for(const y of [1.448,1.682])rod(trim,-1.397,y,-2.165,.104,.044,.104,0,0,0,base,frame);
 for(let j=0;j<6;j++)rod(brass,-1.397+.082*sin(j*PI/3),1.564,-2.165+.082*Math.cos(j*PI/3),.006,.216,.006,0,0,0,base,frame);
 light(7.392,1.56,.535,1.95,0xffb462,3.86);
 const facing=new T.Quaternion(),aim=new T.Euler(0,0,0,'YXZ'),point=new T.Vector3();
 let previous=0;
 function walk(phase,eye,toward,camera,api){
   const open=ease((phase-.064)/.35);
   lever.rotation.z=-.37*(ease(phase/.092)-ease((phase-.134)/.104));
   leaf.rotation.y=-1.537*open;
   // Start on the room side even if the player approached along the wall.
   // Cross the sill before turning left, clear of both the handle and jamb.
   const advance=ease((phase-.117)/.697),step=ease((phase-.49)/.572);
   const rise=sin(PI*advance*3)*.018*api.motion.amount;
   point.set(-.036-3.381*step,1.565+rise,.46-2.16*advance-.254*step);
   camera.position.lerpVectors(eye,point.applyMatrix4(frame.matrixWorld),ease(phase/.395));
   const turn=ease((phase-.336)/.538);
   aim.set(-.076-.047*sin(PI*advance)+.008*turn,-PI/2+.306+1.348*turn,0);
   camera.quaternion.slerpQuaternions(toward,facing.setFromEuler(aim),ease(phase/.373));
   gust(phase*2.32);
   for(const mark of [.287,.492,.657,.82,.965])if(phase>=mark&&previous<mark)api.foley('wood',.91,mark===.492||mark===.82?.14:-.14);
   previous=phase
 }
 return {walk}
}
