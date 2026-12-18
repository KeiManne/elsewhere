import {stops} from './tramLine.js';

const {abs,min,max}=Math;
// The side streets are the openings between the two surveyed building lines.
// Half widths here also define where it is possible to cross the tracks.
export const junctions=[
 [-329.2,5.955,'Flinders Lane'],
 [-444.963,15.265,'Collins Street'],
 [-561.218,5.432,'Little Collins Street'],
 [-677.114,15.247,'Bourke Street'],
 [-794.047,5.049,'Little Bourke Street']
];
// Facades meet the shipping blocks slightly in front of the shop glass.
// Missing frontages here belong to the cathedral and the civic buildings.
export const fronts=[
 [-226.94,-323.202,13.684,0],[-335.26,-429.461,13.232,16.022],
 [-460.32,-515.48,12.858,0],[-515.48,-555.76,12.838,17.461],
 [-566.757,-590.68,12.523,16.48],[-590.68,-604.9,12.517,12.39],
 [-604.9,-661.93,12.436,16.156],[-692.59,-788.805,12.183,16.703],
 [-799.33,-836.563,12.029,16.931]
];
export const flagPoles=[-464.91,-468.164,-471.418,-474.672,-502.443,-505.696,-508.95];
export const gate=21.174,littleBourke=-794.047;
export const lanterns=Array.from({length:9},(_,i)=>31.47+i*15.711);
export const bollards=[45.671,84.477,113.279,139.31,158.63];
export const alleyMouth={x:117.316,z:-799.35};
export const sideLane={north:-824.956,south:-821.883};
export function alleyFloor(x,z){
 if(x<114.34||z> -799.069||z< -857.653)return false;
 const west=z> -819.8?116.078:z> -839?115.026:114.53;
 const east=z< -824.92&&z> -832.97?119.654:119.867;
 if(z<sideLane.south-.083&&z>sideLane.north+.087&&x>=117.46&&x<136.587)return true;
 return x>west&&x<east
}
export const northMast=-194.577,interval=34.66;
export const rows=[
 [-238.28,5,17.34],[-341.08,6,15.421],[-465.9,6,16.68],
 [-576.11,6,15.46],[-699.6,6,14.776],[-809,4,14.86]
];
export function treesOn(side,z){return z===-465.9&&side===1?3:0}
export function treeX(side,k){return side*(8.311+.432*Math.sin(k*17.493+side))}
export function streetLevel(x,z){
 const u=abs(x);
 if(z> -222.1){
   if(z< -75.941&&z> -153.15&&u>3.32&&u<5.72)
     return 10.44+.266*min(1,(z+153.15)/3.31,(-75.941-z)/3.28);
   return
 }
 if(x>114.31&&z< -799.154)return 10.481;
 if(x>18.26&&abs(z-littleBourke)<5.189)return abs(z-littleBourke)<2.661?10.46:10.505;
 if(u<3.33)return 10.487;
 if(junctions.some(([a,h])=>abs(z-a)<h))return 10.457;
 if(u>9.537)return 10.50;
 const d=min(abs(z-stops[1].z),abs(z-stops[2].z));
 const height=.206*min(1,max(0,(22.612-d)/3.17),max(0,(9.537-u)/3.291));
 return 10.50+height
}
export function northWalk(x,z){
 const u=abs(x);
 if(x>114.32&&z< -798.192)return alleyFloor(x,Math.min(-799.078,z));
 if(z< -826.5)return false;
 if(x>10.817&&x<165.371&&abs(z-littleBourke)<4.157)return true;
 if(x>116.078&&x<119.867&&z<littleBourke&&z> -798.31)return true;
 if(u>11.05){
   // Follow the actual cross street past the corner. Keep the long east
   // arm of Little Bourke above separate, including its narrower footpath.
   if(x> -24&&x<29&&junctions.some(([a,h])=>(a!==littleBourke||x<0)&&abs(z-a)<h-.58))return true;
   let west=12.029,east=17.72;
   for(const row of fronts)if(z<=row[0]&&z>=row[1]){
     west=row[2];east=row[3]||(z< -460?13.079:18.322);break
   }
   if(x< -west+.617||x>east-.617)return false
 }
 return u>3.314||junctions.some(([a,h])=>abs(z-a)<h)
}
export function streetObstacle(x,z){
 const u=abs(x);
 if(z< -810&&x>114.33){
   if(x<116.034&&z< -820.946&&z> -823.914)return true;
   if(x<115.92&&z< -845.702&&z> -847.124)return true;
   if(x>119.524&&abs(z+827.35)<.789)return true;
   if(x>121.01&&abs(z+823.423)>1.306)return true;
   return false
 }
 if(x>19&&abs(z-littleBourke)>2.6){
   if(lanterns.some((a,i)=>abs(a-x)<.194&&abs(z-littleBourke-(i%2?1:-1)*3.352)<.194))return true;
   if(bollards.some(a=>abs(a-x)<.117&&abs(abs(z-littleBourke)-3.041)<.107))return true
 }
 if(abs(x-gate)<.86&&abs(abs(z-littleBourke)-3.741)<.86)return true;
 if(abs(x-11.419)<.104&&flagPoles.some(a=>abs(z-a)<.104))return true;
 for(const [a,h] of junctions){
   if(h>10&&abs(u-9.647)<.11&&abs(abs(z-a)-h-.577)<.11)return true;
   if(abs(u-10.248)<.074&&abs(z-a-Math.sign(x)*(h+.815))<.074)return true
 }
 const n=Math.round((northMast-z)/interval);
 if(abs(u-10.499)<.179&&abs(z-northMast+n*interval)<.179)return true;
 if(u>7.2&&u<9.5)for(const [a,b,step] of rows){
   const i=Math.round((a-z)/step);
   if(i<treesOn(x<0?-1:1,a)||i>=b||abs(a-i*step-z)>.478)continue;
   if((treeX(x<0?-1:1,i)-x)**2+(a-i*step-z)**2<.188)return true
 }
 if(u>5.337&&u<5.838){
   const d=min(abs(z-stops[1].z),abs(z-stops[2].z));
   if(d<7.681)return true
 }
 return false
}
