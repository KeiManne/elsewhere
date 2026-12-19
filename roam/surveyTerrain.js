const {sin,cos,hypot,exp,min,max,floor,abs}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
export const sites={
 luna:{name:'Mare Australe',goal:'Reflector',use:'Aim the mirrors',report:'The pulse came back from Earth.',gravity:1.62,
   tint:0x827f80,shade:0x383441,haze:0x353447,air:0,seed:17,range:33,
   field:{x:-192,z:-472,name:'Tranquillity Oval',use:'Face a ball',hint:'There’s a cricket pitch in the crater.'}},
 mars:{name:'Utopia Planitia',goal:'Weather rover',use:'Restart the rover',report:'Wind from the east. There’s still sand in the rain gauge.',gravity:3.71,
   tint:0xba6d48,shade:0x5f3430,haze:0xf4a974,air:.58,seed:23,range:41,
   field:{x:251,z:-611,name:'Wind farm',reach:8.8,look:.354,clearance:25,use:'Release the balloon',hint:'The wind farm still has one balloon left.'}},
 mercury:{name:'Caloris Basin',goal:'Thermal array',use:'Extend the sunshade',report:'The thermometer ran out of numbers.',gravity:3.7,
   tint:0x998679,shade:0x4d3d45,haze:0xe8a879,air:0,seed:49,range:37,
   field:{x:-355,z:-511,name:'Solar furnace',reach:6.13,look:.046,use:'Turn the mirrors',hint:'The mirrors are pointed away from the furnace.'}},
 venus:{name:'Ishtar Terra',goal:'Pressure probe',use:'Vent the pressure valve',report:'The gauge did a full lap and broke the pin.',gravity:8.87,
   tint:0xc19452,shade:0x604231,haze:0xffc969,air:1,seed:57,range:29,
   field:{x:137,z:-359,name:'Steam well',reach:5.67,look:.167,use:'Open the vent',hint:'The other end of the pipe is up on the ridge.'}}
};

// Walk along the contour of a cliff. A suit can clear a ledge on a jump,
// but pushing into a cliff face cannot lift the boots above the surface.
export function suitStep(ground,x,y,z,u,v,vx,vz){
 const dx=u-x,dz=v-z;
 let floorY=ground(u,v);
 const step=hypot(dx,dz);
 if(floorY-y>max(.002,step*.94)){
   const a=ground(u+.09,v)-ground(u-.09,v),b=ground(u,v+.09)-ground(u,v-.09);
   const g=a*a+b*b;
   if(g>.00001){
     const push=max(0,(dx*a+dz*b)/g),along=max(0,(vx*a+vz*b)/g);
     u-=a*push;v-=b*push;
     vx-=a*along;vz-=b*along;
     floorY=ground(u,v)
   }
   if(floorY-y>max(.002,hypot(u-x,v-z)*.94)){
     u=x;v=z;vx=vz=0;floorY=ground(u,v)
   }
 }
 return {x:u,z:v,vx,vz,floorY,drop:y-floorY>max(.032,step*1.03)}
}

// A continuous height field in metres with no simulation or texture reads
// required to find the surface ahead of the ship. Each site is reproducible.
export function surveyTerrain(key){
 const site=sites[key],{field,seed,range}=site;
 let state=seed;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const offsets=Float32Array.from({length:256*256},()=>random()*2-1);
 const hash=(x,z)=>offsets[(x&255)+((z&255)<<8)];
 function noise(x,z){
   const i=floor(x),j=floor(z),u=smooth(x-i),v=smooth(z-j);
   return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v)
 }
 // Sparse impacts with a shallow floor, a lip and a long fall of ejecta.
 // Even the widest lip dies inside its cell.
 function crater(x,z,step,fold){
   const i=floor(x/step),j=floor(z/step);
   const r=step*(.216+.1*hash(i+39,j-41));
   const u=x-step*(i+.5+.085*hash(i+7,j-2)),v=z-step*(j+.5+.085*hash(i,j+3));
   const q=(u*u+v*v)/(r*r);
   if(q>=1.64)return 0;
   const a=q+.049*fold*q;
   return r*(.074*exp(-((a-.968)**2)*24)-.227*(1-smooth((a-.076)*1.19)))*smooth((1.64-q)*3.71)
 }
 const lunar=key==='luna',mars=key==='mars',mercury=key==='mercury';
 function landscape(x,z){
   const a=noise(x*.00427,z*.00427),b=noise(z*.0113,x*.0113);
   const fold=noise(x*.056+2.73,z*.056),fine=noise(z*.216,x*.216);
   const talus=.127*fine+.039*noise(x*.522,z*.522);
   const far=smooth((x*x+z*z-381)/12340);
   if(mars){
     // A dry braided wash below wind-cut tablelands. Faults are offset
     // at each terrace. Sand on the floor takes a long, asymmetric curl.
     const channel=z*.024+x*.009+.67*noise(.024*x,.024*z);
     const dune=.33*(1.-abs(sin(channel*2.7)))**2+.138*cos(channel*11+fold);
     const hill=noise((x+16*b)*.006,(z+12*fold)*.005)+.29*b-.088*fold+.045*fine;
     const mesa=9*smooth((hill+.11)*7)+27*smooth((hill-.132)*5.6)+21*smooth((hill-.48)*4.7);
     return talus+.62*fold+dune+(4.4*b+6.1*a+mesa+1.98*fold)*far
   }
   if(!lunar&&!mercury){
     // Long, angular tessera ridges interrupted by basalt steps.
     const split=abs(noise((x+7*b)/82,(z+.61*x)/171));
     const bench=abs(noise((z-x*.26)/41,(x+18*fold)/128));
     return .143*fold+talus+(.4+far)*.87*smooth((fine+.39)*2.31)
       +far*(15*a+5*b+23*split+9*bench+15*smooth((split-.53)*7.6))
   }
   const ejecta=crater(x+22,z-33,54,fine)+crater(z-11,x+16,13,fold);
   const hollow=crater(x-232,z+163,294,fold)+crater(z+41,x-37,126,fine);
   if(mercury){
     const scarp=abs(noise((x+z*.441)/131,z/53)+fold*.072);
     return 1.8*talus+.55*fold+.83*ejecta+far*(12*a+4.2*b+9*scarp+14*smooth((scarp-.56)*8.2)+1.41*hollow)
   }
   const basin=smooth((hypot(x-field.x,z-field.z)-44)/41);
   const ring=16*exp(-((basin-.61)**2)*13);
   return talus+.39*fold+ejecta+far*(8.6*a+3*b+3.1*abs(b+.37*fold)+.68*fold+hollow+ring)
 }
 const fieldY=landscape(field.x,field.z);
 function height(x,z){
   const d=x*x+z*z;
   let y=landscape(x,z);
   if(d<4900){
     const path=smooth((abs(x)-1.6)/7)+smooth((abs(z+range*.5)-range*.59)/8);
     y*=.127+.873*min(1,path);
     y*=smooth((d-24)/53)*smooth((x*x+(z+range)**2-6)/46)
   }
   const u=x-field.x,v=z-field.z;
   if(abs(u)<61&&abs(v)<61){
     const pad=lunar?max(abs(u)*1.61,abs(v)):hypot(u,v);
     const clear=lunar?31:13;
     y=mix(fieldY,y,smooth((pad-clear)/25))
   }
   return y
 }
 return {site,goal:-range,height,fieldY}
}
