import {streetLevel,northWalk,streetObstacle} from './tramStreets.js';
const {max,min,hypot,abs}=Math;
export const floor=10.5,quay=2.56,landing=-82,stair=-103,steps=48;
export const gallery={first:-138,bay:2.866,front:42.6,pier:40.885,radius:.281};
export function south(x){
 return x< -109?23+(x+109)*.184:x<0?46+x*23/109:46+x*.288
}
export function north(x){
 return x< -174?-88.6+(x+174)*.13:x< -34?-59.2+(x+34)*.21:-49+x*.3
}
export const port={x:-127.3,z:south(-127.3)+14.05,name:'South Beach',icon:'sun'};
export const tables=[[26,-139],[33,-139],[40,-139],[47,-139],[33,-131],[40,-131],[47,-131]];
export const garden=[[22,-147],[31,-147],[40,-147],[49,-147],[56,-136],[56,-145]];
export const posts=[-57.24,-12.48,32.28,77.04];
export const clocks={x:-33.56,z:-188.19};
export function here(x,z){
 return [(clocks.x+clocks.z-x-z)*Math.SQRT1_2,(x-clocks.x-z+clocks.z)*Math.SQRT1_2]
}
export function elevation(x,z){
 if(z>0&&x< -15&&z-south(x)<9.65)return quay;
 if(z>0&&x<landing)return quay+(floor-quay)*max(0,(x-stair)/(landing-stair));
 const street=streetLevel(x,z);
 if(street!=null)return street;
 if(z<=-201.14&&z>=-220.924||z< -156&&abs(x)<10.364)return 10.45;
 if(z< -173&&x< -18&&x> -46){
   const [u,v]=here(x,z);
   if(abs(u)<6.31)return floor+1.456*max(0,min(1,(4.145-v)/3.112))
 }
 return floor
}
export function tread(x,z){
 // The camera follows the grade. A foot plants on the solid step below it.
 if(z< -173&&z> -201.14&&x< -18&&x> -46){
   const [u,v]=here(x,z);
   if(abs(u)<6.31&&v>=0)return floor+.182*max(0,min(8,Math.ceil((4.084-v)/.389)))
 }
 return x>=stair&&x<=landing&&z>=south(x)+9.65&&z<=south(x)+19.77?paving(x):elevation(x,z)
}
export function paving(x){
 return x<=stair?quay:x>=landing?floor:quay+(floor-quay)*
   Math.ceil((x-stair)*steps/(landing-stair))/steps
}
export function edge(x){
 // The gallery is straight, even where the riverbank bends.
 return x<gallery.first+gallery.bay*13.5?gallery.front-.13-south(x):x< -82?19.42:x< -38?19.41:22.33
}
export function walkway(x,z){
 if(x>=-130.74&&x<=-12.8&&z>south(x)+.94&&z<south(x)+edge(x))return true;
 if(z< -222.1&&northWalk(x,z))return true;
 if(z> -76.29&&z< -67.51&&x>3.373&&x<11.215)return true;
 if(z< -76.16&&z> -156.1&&abs(x)>3.373&&abs(x)<5.58)return true;
 if(x>=-14.68&&x<=14.68&&z>=-197&&z<65){
   if(z>-66&&abs(x)<10.79)return false;
   if(z>-156&&z<=-66&&abs(x)<10.98)return false;
   return true
 }
 if(z<=-153.05&&z>=-200&&x>=-15.67&&x<=16.21)return true;
 if(z<=-116.59&&z>=-199.29&&x>=14.1&&x<=61.959)return true;
 if(z<=-224&&z>=-235.55&&x>=15.86&&x<72)return true;
 if(z<=-196.74&&z>=-227.14&&x>=-179.2&&x<=106.9)return true;
 if(x>=-46&&x<=-14&&z< -167&&z>=-200){
   const [u,v]=here(x,z);
   return abs(u)<5.605?v>.673:v>.971
 }
 return false
}
export function blocksFoot(x,z){
 if(!walkway(x,z))return true;
 if(z< -88.53&&z> -139.86&&abs(x)>5.081&&abs(x)<5.63)return true;
 if(z< -222.1&&streetObstacle(x,z))return true;
 if(abs(abs(x)-14.746)<.633&&posts.some(z0=>abs(z-z0)<1.183))return true;
 if(x>14&&z< -116.5){
   if(z< -182.12&&z> -194.92&&x>16.145&&x<50.852)return true;
   if(z> -151&&z< -126){
     for(const [a,b] of tables)if((x-a)**2+(z-b)**2<3.042)return true;
     for(const [a,b] of garden)if(abs(x-a)<1.027&&abs(z-b)<1.027)return true
   }
   if(abs(z+195)<.16&&x<52.041&&abs(x-15.4-2.8*Math.round((x-15.4)/2.8))<.24)return true
 }
 if(z< -167&&x<=-14){
   const [u,v]=here(x,z);
   if(v>-.76&&v<4.102&&abs(u)<6.461&&(abs(u)>5.64||abs(abs(u)-1.71)<.095))return true;
   if(x< -44&&abs(z+199.81)<.129&&abs(((-x-44.79+2.9105)%5.821)-2.9105)<.129)return true
 }
 if(z< -65&&z> -167&&x< -14.148)return true;
 if(z>0&&x< -15){
   if(x<stair&&abs(z-gallery.pier)<gallery.radius){
     const span=gallery.bay*3,u=x-gallery.first;
     if(hypot(u-span*Math.round(u/span),z-gallery.pier)<gallery.radius)return true
   }
   if(x< -125.07&&(x< -129.65||abs(z-port.z)>1.922&&abs(z-port.z)<3.77))return true;
   if(hypot(x+122-2.52,z-south(-122)-3.187)<.153||hypot(x+122+2.52,z-south(-122)-2.18)<.153)return true;
   const q=z-south(x);
   if(x> -104.54&&q>9.033&&q<10.224||x> -104.41&&x< -81&&q>19.05)return true;
   if(q<9.033&&x> -16.05||q>9&&x< -15.25&&z<51.71&&x> -16.3)return true;
   if(q<9.033&&x> -80&&x< -29&&q>4.26)return true;
   if(x< -104.21&&(hypot(x+115.9,z-38.85)<.63||hypot(x+106.3,z-25)<.41||hypot(x+106.43,z-41.65)<.43))return true;
   if(hypot(x+80.56,z-40.74)<.51||hypot(x+28.78,z-59.39)<.43)return true;
   if(x>=-80&&x< -22&&hypot(x+56.68,z-83.66)<32.01)return true
 }
 return false
}
