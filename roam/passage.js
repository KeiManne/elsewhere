// Port end of the covered walk. Build both mouths from the same frame so
// the centre aisle, ironwork and strip of terrazzo agree after the cut.
export const passage={x:68.873,z:20,name:'Melbourne',icon:'city'};
const posts=[6.715,36.266];
export function blockedWalk(x,z,vehicle){
 const offset=Math.abs(z-passage.z);
 if(x>65.236&&offset<3.73&&(vehicle||offset>1.964||x>70.798))return true;
 return Math.abs(z-15.557)<.166&&posts.some(a=>Math.abs(x-a)<.166)
}

const iron=0x214445,cream=0xeadabe,stone=0xaa8b67,brass=0xc49355,black=0x22272a;
const {PI}=Math;
export function passageFrame({box,light,label},name){
 box(0,2.35,-3.19,8.44,4.7,1.073,iron);
 box(0,1.741,-2.586,4.526,3.59,.248,black);
 for(let j=0;j<10;j++){
   const x=(j-4.5)*.394;
   light(x,1.875,-2.428,.371,1.632,.061,j%3===1?0xffd894:0xffedc4);
   light(x,2.986,-2.428,.371,.367,.061,0xe9cc95);
   box(x,.533,-2.398,.355,.931,.06,iron)
 }
 for(const d of [-1,1]){
   for(const x of [.063,1.915])box(d*x,1.584,-2.362,.122,3.141,.11,iron);
   const x=d*.247;
   box(x,1.145,-2.231,.059,.773,.055,brass);
   for(const y of [.805,1.496])box(x,y,-2.286,.129,.116,.134,brass);
   box(.987*d,1.029,-2.361,1.906,.155,.067,brass)
 }
 box(0,2.739,-2.374,3.96,.113,.147,iron);
 box(0,.193,-2.336,3.957,.244,.134,brass);
 box(0,3.543,.328,4.717,.182,6.186,stone);
 box(0,4.627,.438,6.464,.496,6.879,iron);
 for(const d of [-1,1]){
   const x=2.846*d;
   box(x,2.204,.394,1.352,4.408,6.418,stone);
   box(x,.561,.395,1.531,1.123,6.451,iron);
   for(let j=0;j<6;j++)box(x,1.452+j*.436,3.58,1.365,.413,.179,j%2?cream:0xe2c69f);
   for(const h of [.15,.889,1.14,3.558,3.968,4.232])box(x,h,3.64,1.666,.166,.637,h===.889||h===3.968?brass:iron);
   for(let j=0;j<5;j++){
     const z=3.269-j*1.255;
     box(d*2.114,1.806,z,.246,3.484,.158,iron);
     box(d*1.988,2.717,z,.149,.496,.277,black);
     light(d*1.923,2.717,z,.148,.378,.186,0xffdf96)
   }
   light(x,2.462,3.741,.241,1.503,.188,0xffeac4);
   for(const s of [-1,1])box(x,2.463+.811*s,3.734,.329,.14,.263,brass)
 }
 for(let i=0;i<5;i++){
   const z=3.226-i*1.216;
   box(0,3.362,z,4.377,.241,.212,iron);
   for(const x of [-1.976,1.976])for(let j=0;j<4;j++)
     box(x,2.939+j*.084,z,.448+.216*j,.109,.211,j===1?brass:iron)
   light(0,3.237,z,1.371,.091,.242,0xffe4ba)
 }
 box(0,3.947,3.385,4.856,1.156,.576,iron);
 for(const h of [3.485,4.381])box(0,h,3.709,4.334,.066,.089,brass);
 label(0,3.93,3.704,4.253,.773,name,'#10383a','#ffe8bd');
 box(0,4.654,3.619,7.702,.276,.88,cream);
 box(0,4.887,3.616,7.847,.197,1.031,iron);
 for(let i=0;i<17;i++)box(0,.009,3.557-i*.365,3.998,.018,.35,i%2?0xb69e7d:0xbda681);
 for(const x of [-1.531,1.531])box(x,.022,.611,.038,.014,5.98,brass)
}
export function wayfinding({aim,box,post,label}){
 for(const x of posts){
   aim(x,15.557,-PI/2);
   post(0,3.088,0,.166,6.176,iron);
   post(0,.412,0,.251,.824,iron);
   box(2.191,6.011,0,4.521,.177,.144,iron);
   box(2.775,5.324,0,3.516,1.348,.146,iron);
   for(const u of [1.226,4.367])box(u,5.372,.066,.048,1.316,.031,brass);
   label(2.774,5.164,.091,3.056,.791,'Melbourne   ↑','#164444','#fff0c9');
   label(2.774,5.746,.091,3.056,.366,'Southbank Walk','#214b48','#ffe9bc');
 }
}
