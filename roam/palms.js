// At The Palms, +X runs south along the shopfront and +Z faces the ocean.
// The door, stairs, upstairs cutout and walking camera share one set of treads.
const {cos,sin,min,max,PI}=Math;
export const frontage=5.61,fastlaneDoor={x:4.986,z:46.45};
// The Palms shares the upstairs partition with Alto.
// The street entrances and the first flight stay in their original place.
export const annex=3.52,backWall=-9.111-annex;
export const sill=.04,tread=.27,rise=.188,count=11,storey=sill+2*count*rise;
export const start=2.47,radius=.78,run=count*tread,bend=start+run,landing=bend+radius;
export const lip=radius+run,finish=lip+radius;
const quarter=PI*.5*radius,first=bend+quarter,second=first+run;
export const length=second+quarter;
export function climb(at){
 const d=min(length,max(-.624,at));
 let x=0,z=-d,a=0;
 if(d>second){
   a=PI/2+(d-second)/radius;
   x=lip-radius*cos(a);z=-bend-radius*sin(a)
 }else if(d>=first){
   x=radius+d-first;z=-landing;a=PI/2
 }else if(d>bend){
   a=(d-bend)/radius;x=radius*(1-cos(a));z=-bend-radius*sin(a)
 }
 const step=(min(run,max(0,d-start))+min(run,max(0,d-first)))/tread;
 return {x,y:sill+step*rise,z,yaw:-a,step}
}
export function workplace(T){
 const root=new T.Group();
 root.rotation.y=-PI/2;root.position.set(frontage,storey,fastlaneDoor.z);
 return root
}
