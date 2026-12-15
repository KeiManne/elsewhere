import {height as h,rim,border} from './terrain.js';
const {sin,cos,abs}=Math;

// These seeds pick up the original basin sequence at each rock belt.
// The house uses the same forms from a distance, without loading a district.
export function escarpment(solid,skyline,crestLine){
 let seed=2469020624;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<4;j++)for(let i=0;i<59;i++){
   const side=j%2?-1:1;
   const x=j<2?side*(rim+7):(i-29)*11.6,z=j<2?(i-29)*11.6:side*(rim+7);
   if((z<0&&abs(x-border.city.x)<70)||(abs(z+18)<46&&x<0)||(abs(z)<85&&x>0))continue;
   const tower=6+rand()**2*13,high=(z< -20&&x>-50&&x<10)?.23:1;
   const w=7+rand()*6,y=h(x,z)-12,angle=.27*j+.18*i;
   const relief=high*(tower*1.28+6.5*sin(i*.78)+2.7*sin(i*2.97));
   const wall=11+relief;
   const ridge=cos(i*1.17+j*.94);
   solid(ridge<-.17?crestLine:skyline,x,y+wall*.5,z,w*(1.43+ridge*.41),wall,w*1.36,0x81624d,angle);
   if(i%3)solid(skyline,x-6*side,y+wall*.27,z-5.3*side,w*.71,wall*.64,w*.59,0x87674e,2.43*angle)
 }
 return seed
}

export function outcrops(solid,mesa,spire,fin,rock,solids){
 let seed=3040778497;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 // Pools of rock, not a solid wall. The old trade routes pass between them.
 for(let i=0;i<118;i++){
   const theta=i*2.4,r=71+rand()*224,x=sin(theta)*r,z=cos(theta)*r;
   if((abs(x-border.city.x)<45&&z<0)||(abs(z+13)<44&&abs(x)>48))continue;
   if((abs(x+146)<24&&abs(z-118)<24)||Math.hypot(x+98,z+79)<34||Math.hypot(x-93,z-44)<30)continue;
   const size=3+rand()*11,top=5+rand()*22,b=h(x,z)-3;
   if((z>39&&abs(x)<118)||(z>90&&i%3)||abs(x)<90&&z<0)continue;
   const high=i%5===1||i%5===3,broken=i%3===2;
   solid(high?spire:broken?fin:mesa,x,b+top*.45,z,size*.91,top*1.13,size*.88,high?0x694734:0x835c46,theta);
   solid(broken?spire:fin,x+size*.46,b+top*.174,z+size*.22,size*.39,top*.75,size*.45,0x75513d,theta*.57);
   if(high||broken){
     const sign=cos(theta)<0?-1:1;
     solid(fin,x-.438*size,b+top*.08,z+.216*sign*size,size*.492,top*.673,size*.53,0x755443,-.17*theta);
     solid(spire,x-.49*size,b+top*.19,z-.48*sign*size,size*.257,top*.662,size*.293,0x795238,.41*theta)
   }
   if(!rock)continue;
   // Shelves fracture downhill. Keep the solid core inside the mapped
   // outcrop and scatter only boot-height fragments on the open sand.
   for(let j=0;j<21;j++){
     const a=theta+j*2.41,r=size*(.66+.021*j);
     const u=x+cos(a)*r,w=z+sin(a)*r;
     const s=.06+.23*(.5+.5*sin(29*a))**3;
     rock(u,h(u,w)-s*.21,w,s*1.84,s,s*1.16,j%2?0x765642:0x594136,a,.19*cos(a))
   }
   solids.push([x,z,size*.87,size*.9])
 }
 return seed
}
