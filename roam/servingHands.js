import {counterMesh} from './counterMesh.js';
import {food} from './masa.js';
import {grasp} from './grasp.js';

const {sin,cos,PI}=Math,tau=2*PI;

// The short cuff hides the wrist cut even at full reach. The longer
// sleeve bunches behind it and continues past the bottom of the frame.
function hand(T,parent,mat,side,origin,yaw,roll,targets){
 const group=new T.Group(),g=grasp(T,origin,yaw,roll,targets,side);
 parent.add(group);group.add(new T.Mesh(g,mat));
 const m=counterMesh(T,group,mat);
 const rings=[[28,24,25],[11,29,36],[0,37,40],[1,39,42],[5,39,42],[7,37,42],
   [32,38,41],[42,38,42],[43,39,43],[44,38,42],[46,38,42],[48,40,44],
   [51,46,49],[56,49,52],[64,46,53],[76,44,51],[85,49,55],[107,52,58],
   [139,52,59],[166,56,61],[213,64,65],[285,69,77],[441,74,81],[573,76,84]];
 m.grid(72,rings.length-1,(u,v,i,j)=>{
   const [t,width,height]=rings[j],a=tau*u;
   const open=t>46;
   const fold=open?2.47*sin(9*a+13*v)+2.83*sin(6*a-8*v):.49*sin(31*a);
   const h=sin(a)*(height+fold),r=cos(a)*(width+fold);
   const z=t+(open?6.5*sin(4*a+8*v):1.68*sin(3*a));
   const angle=yaw-.00164*t*(1-t/600);
   m.vertex(.001*side*(origin[0]+sin(angle)*z+cos(angle)*r),
     .001*(origin[1]+h-.401*t),.001*(origin[2]+cos(angle)*z-sin(angle)*r),
     j===4||j===9?0x66554a:open?0x26232a:0x27272c,.904+fold*.073,food.cloth,u,v)
 },true);
 m.build();
 return group
}

// The index and middle finger carry the far lip of the taco. Leave
// space for the near edge between the thumb and palm.
export function cradle(T,parent,mat,side){
 const wrist=[161,9,-14];
 const group=hand(T,parent,mat,side,wrist,1.023,.544,[
   [[50,32,58],[-.964,.21,-.019],[96,24,98]],
   [[32,39,-53],[-.724,.127,.672],[59,32,-118]],
   [[47,21,-53],[-.747,.29,.613],[71,7,-101]],
   [[61,3,-44],[-.769,.32,.591],[86,-9,-93]],
   [[79,-7,-24],[-.612,.446,.656],[99,-21,-70]]
 ]);
 // Relax the knuckles and reach down to opposite edges while the
 // tortilla still lies flat. Only the first third of the lift changes
 // this pose. The closed hand then travels with the food.
 const open=grasp(T,wrist,1.023,.544,[
   [[57,-28,63],[-.963,-.172,.133],[96,-12,88]],
   [[36,-25,-83],[-.42,-.893,.166],[44,29,-107]],
   [[55,-27,-70],[-.284,-.936,.222],[63,25,-104]],
   [[74,-26,-54],[-.29,-.864,.415],[74,4,-74]],
   [[95,-26,-19],[-.613,-.43,.568],[85,-17,-63]]
 ],side);
 const mesh=group.children[0],props=['position','normal'].map(name=>{
   const attr=mesh.geometry.attributes[name];
   attr.setUsage(T.DynamicDrawUsage);
   return {attr,end:attr.array.slice(),start:open.attributes[name].array}
 });
 open.dispose();
 let old=-1;
 group.place=(t,arrive)=>{
   const arc=4*t*(1-t);
   group.position.set(side*(.213*(1-arrive)+arc*(.0215-.017*t)),.039*(1-t),.163*(1-arrive));
   if(t===old)return;
   for(const {attr,end,start} of props){
     for(let i=0;i<end.length;i++)attr.array[i]=start[i]+(end[i]-start[i])*t;
     attr.needsUpdate=true
   }
   // The far fingers clear the edge first. Bring the thumb over the
   // near edge later, once the tortilla is upright between the palms.
   const a=props[0].attr;
   const far=-.002*(1-t)-.003*arc,near=.001+(.016*t-.009)*arc;
   for(let i=0;i<a.count;i++){
     const w=T.MathUtils.smoothstep(.128-Math.abs(a.getX(i)),0,.032);
     const thumb=T.MathUtils.smoothstep(a.getZ(i),-.009,.024);
     a.setZ(i,a.getZ(i)+w*(far+(near-far)*thumb))
   }
   old=t
 };
 return group
}

export function pinch(T,parent,mat,spoon){
 const z=spoon?10:31;
 return hand(T,parent,mat,1,[102,46,30],1.02,1.35,[
   [[0,19,z],[-.97,-.18,-.156],[49,23,91]],
   [[-3,17,-z],[.08,-.68,.722],[6,64,-36]],
   [[15,16,4-z],[.17,-.45,.89],[26,58,-52]],
   [[34,18,spoon?-4:-18],[.19,-.26,.92],[48,45,-71]],
   [[51,23,-13],[.34,-.22,.935],[74,37,-81]]
 ])
}
