// Model space is in metres. The nose points down +X, the rear wheels
// are wider, and every tyre meets the same plane as the player's shoes.
export const pit={x:.08,z:-10.172,yaw:-.203};
const c=Math.cos(pit.yaw),s=Math.sin(pit.yaw);
export function inBay(x,z){
 const a=x-pit.x,b=z-pit.z;
 return {u:c*a-s*b,v:s*a+c*b}
}
export function inRoom(u,v){
 return {x:pit.x+c*u+s*v,z:pit.z-s*u+c*v}
}
// Follow the open space between the two axles and the front wing.
const bounds=[
 [-2.28,-1.44,.982],[-2.59,-2.19,.561],[-1.52,.81,.783],
 [.77,2.41,.241],[1.21,1.97,.98],[2.031,2.676,.986]
];
export function carDistance(x,z){
 const {u,v}=inBay(x,z);
 let gap=Infinity;
 for(const [a,b,w] of bounds){
   gap=Math.min(gap,Math.hypot(Math.max(0,a-u,u-b),Math.max(0,Math.abs(v)-w)))
 }
 return gap
}
