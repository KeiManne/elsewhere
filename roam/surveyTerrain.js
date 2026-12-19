const {sin,cos,hypot,exp,min,max}=Math;
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
// The two level areas are cut into the same elevation field as the
// approach and the walk. Local units on the ground are metres.
export const sites={
 luna:{name:'Mare Australe',goal:'Reflector',use:'Aim the mirrors',report:'The pulse came back from Earth.',gravity:1.62,
   tint:0x827f80,shade:0x383441,haze:0x353447,air:0,seed:17,craters:31},
 mars:{name:'Utopia Planitia',goal:'Weather rover',use:'Restart the rover',report:'Wind from the east. There’s still sand in the rain gauge.',gravity:3.71,
   tint:0xba6d48,shade:0x5f3430,haze:0xf4a974,air:.85,seed:23,craters:12},
 mercury:{name:'Caloris Basin',goal:'Thermal array',use:'Extend the sunshade',report:'The thermometer ran out of numbers.',gravity:3.7,
   tint:0x998679,shade:0x4d3d45,haze:0xe8a879,air:0,seed:49,craters:48},
 venus:{name:'Ishtar Terra',goal:'Pressure probe',use:'Vent the pressure valve',report:'The gauge did a full lap and broke the pin.',gravity:8.87,
   tint:0xc19452,shade:0x604231,haze:0xffc969,air:1,seed:57,craters:8}
};
export function surveyTerrain(key){
 const site=sites[key],seed=site.seed;
 let state=seed;
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const pits=Array.from({length:site.craters},(_,i)=>{
   const a=random()*6.28,d=17+random()*74,r=2.4+random()*10;
   return [cos(a)*d,sin(a)*d,r,.19+random()*.21]
 });
 const range0=key==='mars'?41:key==='venus'?29:key==='mercury'?37:33;
 function height(x,z){
   const d=hypot(x,z),limit=smooth((d-26)/146);
   const field=sin(x*.137+seed)*cos(z*.163-x*.08)+.46*sin(x*.33+z*.31)+.19*sin(z*.723-x*.7+seed);
   const folds=sin(.041*x+seed+.98*sin(z*.067))+.72*cos(z*.063-.36*sin(x*.087))+.32*sin(x*.15+z*.11);
   let y=.63*field+.089*cos(z*2.34+x*.23)+.054*sin(z*3.18+x*2.21);
   y+=limit*(12+13*folds+3.6*field+(key==='venus'?5*sin(.07*z):0));
   if(d<124)for(const [a,b,r,h] of pits){
     if(Math.abs(x-a)>r*1.65||Math.abs(z-b)>r*1.65)continue;
     const q=hypot(x-a,z-b)/r;
     y+=r*h*(.42*exp(-((q-1)**2)*29)-1.12*(1-smooth(q)))
   }
   if(key==='mars'){
     const mesa=smooth((d-55)/45)*smooth((folds-.44)*3);
     y+=14.5*mesa+.27*sin(x*.85+sin(z*.32))
   }
   const path=smooth((Math.abs(x)-1.6)/6)+smooth((Math.abs(z+range0*.5)-range0*.59)/4);
   y*=.235+.765*min(1,path);
   return y*smooth((d-4.8)/4)*smooth((hypot(x,z+range0)-2.25)/4.33)
 }
 return {site,random,goal:-range0,height}
}
