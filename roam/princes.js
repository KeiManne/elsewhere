import {posts,south,north,floor as floorY,quay,stair,steps,landing,paving} from './riverWalk.js';
import {masonry,lamp} from './civic.js';
import {promenade} from './southbank.js';
import {edgeStone,post,handrail,tactile} from './trackBed.js';
const {sin,cos,PI}=Math;
const dark=0x273233,iron=0x395048,stone=0x817970,bright=0xa89e8f;
const cap=0xa69c88,bronze=0xcb9c53,light=lamp+0xffde9c;
const tile=0x3000000+0x8c8580;
export function banks(T,scene,material){
 const {box,face,bar,turn,finish}=masonry(T,scene,material);
 promenade(T,scene,material);
 function cut(x,x2,a,b,c,d,y,ink){
   face([x,y,a],[x,y,b],[x2,y,d],[x2,y,c],ink)
 }
 // The river edge follows the curve between the jetties. The lower
 // promenade continues into the shade underneath the bridge.
 const spans=[-690,-380,-280,-210,-174,-156,-136,-109,-34,-15,0,184,425,640];
 for(let i=1;i<spans.length;i++){
   const l=spans[i-1],r=spans[i],a=north(l),b=north(r),c=south(l),d=south(r);
   cut(l,r,-203,a,-203,b,2.7,tile);
   cut(l,r,c,524,d,524,quay,tile);
   face([l,-2,a],[r,-2,b],[r,2.71,b],[l,2.71,a],0x625954);
   face([r,-2,d],[l,-2,c],[l,quay,c],[r,quay,d],0x585256);
   for(const h of [2.33,2.61])bar(l,h,a,r,h,b,.092,cap,5);
   bar(l,quay-.13,c,r,quay-.13,d,.167,cap,5)
 }
 const rail=handrail+0xa69988,enamel=post+0x31504d;
 for(let i=0;i<steps;i++){
   const x=stair+(landing-stair)*i/steps,r=stair+(landing-stair)*(i+1)/steps;
   const y=paving(.5*(x+r)),a=south(x),b=south(r);
   cut(x,r,a+9.65,a+19.77,b+9.65,b+19.77,y,tile);
   face([x,y-.173,a+9.65],[x,y-.173,a+19.77],[x,y,a+19.77],[x,y,a+9.65],edgeStone);
   // The undercut holds a dark line beneath each honed nosing.
   box(x-.003,y-.036,a+14.71,.008,.036,10.12,0x372e29);
   box(x+.026,y-.006,a+14.72,.081,.02,10.096,0xb8af9f);
   face([x,quay,a+9.65],[x,y,a+9.65],[r,y,b+9.65],[r,quay,b+9.65],edgeStone);
   if(i%6===1)for(const side of [9.881,19.48]){
     const z=a+side,u=z+(side<14?.817:-.817);
     bar(x,y,z,x,y+.755,z,.031,enamel,8);
     turn(x,y,z,[[0,.089],[.027,.089],[.037,.071],[.056,.052],[.106,.041]],rail,10);
     bar(x,y+.671,z,x,y+.707,z,.042,rail,8);
     box(x-.009,y-.096,u,.026,.085,.412,0x383124);
     box(x-.023,y-.105,u,.011,.032,.342,light)
   }
 }
 // The tactile strips are flush. They never add another step to the walk.
 for(const x of [stair-.871,landing+.366]){
   const r=x+.505;
   cut(x,r,south(x)+10.14,south(x)+19.08,south(r)+10.14,south(r)+19.08,paving(x)+.004,tactile+0xbfa674)
 }
 for(const side of [9.881,19.48]){
   for(const h of [.48,.92])bar(stair,quay+h,south(stair)+side,landing,floorY+h,south(landing)+side,h>.5?.044:.021,h>.5?rail:enamel,10);
   for(const x of [stair,landing]){
     const to=x===stair?x-.87:x+.87;
     bar(x,paving(x)+.92,south(x)+side,to,paving(x)+.92,south(to)+side,.044,rail,8);
     bar(to,paving(x)+.92,south(to)+side,to,paving(x),south(to)+side,.033,enamel)
   }
 }
 for(const [l,r] of [[landing,-15.25]]){
   const a=south(l)+9.65,b=south(r)+9.65;
   cut(l,r,a,264,b,264,floorY,tile);
   face([l,quay,a],[l,floorY,a],[r,floorY,b],[r,quay,b],0xb6a999);
   bar(l,floorY-.22,a,r,floorY-.22,b,.26,bright,4);
   for(let i=0;i<24;i++){
     const f=i/24,x=l+(r-l)*f,z=a+(b-a)*f;
     box(x,6.43,z,.194,8.06,.376,0x968d82)
   }
 }
 // Deck under the station and the plaza over the railway.
 box(-360,6.067,-146,689.4,8.66,96,0x5b4c43);
 box(300,6.5,-141.5,568.78,7.91,114.6,0x826d59);
 box(0,4.6,-733,2300,11.44,1072,0x4a4340);
 box(0,7.2,-205,434,6.5,48,tile);
 box(64.2,7.1,-146,97.91,6.76,109,tile);
 box(0,6.96,186.5,30.5,6.86,242,0x6f6057);
 box(82.72,6.8,191,135.05,7.2,181,0x596b3a);
 return finish(false)
}

export function lamps(T,scene,mat){
 const {box,bar,turn,finish}=masonry(T,scene,mat);
 for(const x of [-14.746,14.746])for(const z of posts){
   const y=floorY;
   box(x,y+.592,z,1.021,1.184,2.162,0x676260);
   box(x,y+1.21,z,1.12,.115,2.286,cap);
   turn(x,y+1.24,z,[[0,.345],[.12,.342],[.149,.227],[.29,.196],[.339,.211],[.38,.124],[.886,.083],[.94,.147],[1.193,.101],[1.225,.027],[1.45,0]],iron,12);
   for(const dir of [-1,1]){
     const b=z+dir*.56,cy=y+2.38;
     bar(x,cy-.174,z,x,cy-.174,b,.053,dark);
     bar(x,cy-.636,z,x,cy-.18,b,.047,iron);
     for(let j=0;j<7;j++){
       const t=j*PI*2/7;bar(x,cy-.321+.122*cos(t),z+dir*(.319+.119*sin(t)),x,cy-.321+.122*cos(t+.898),z+dir*(.319+.119*sin(t+.898)),.018,bronze,5)
     }
     turn(x,cy,b,[[-.354,.031],[-.25,.123],[-.186,.103],[-.076,.127],[0,.19],[.042,.107],[.353,.202,light],[.533,.189,light],[.653,.113,light],[.685,.147],[.715,.159],[.821,.035],[.924,0,bronze]],iron,9);
     for(let k=0;k<4;k++){
       const r=k*PI/2;
       bar(x+sin(r)*.102,cy+.039,b+cos(r)*.102,x+sin(r)*.213,cy+.407,b+cos(r)*.213,.014,dark,5);
       bar(x+sin(r)*.213,cy+.407,b+cos(r)*.213,x+sin(r)*.099,cy+.692,b+cos(r)*.099,.014,dark,5)
     }
   }
 }
 return finish()
}

export function bridge(T,scene,mat){
 const {box,bar,face,turn,finish}=masonry(T,scene,mat);
 const black=0x354144,cream=0xd5c7ad;
 box(0,9.934,-65,30.5,.896,263,tile);
 box(0,9.16,-17,30.2,.689,143,0x4e5552);
 for(const s of [-1,1]){
   const x=s*15.08;
   for(let i=0;i<3;i++){
     // The load is carried by the curved underside. Run the spandrel
     // uprights right down to the arch, then add the picking-out in gold.
     const start=-57.24+i*44.76;
     const arch=t=>5.26+2.886*(1-(t*2-1)**2);
     box(x,9.991,start+22.38,.468,.144,44.94,cream);
     box(x,8.846,start+22.38,.449,.165,44.92,cream);
     for(let j=0;j<28;j++){
       const t=j/28,q=(j+1)/28,y=arch(t),v=arch(q);
       const a=start+44.76*t,b=start+44.76*q;
       box(x,4.5+y*.5,a,.458,9.36-y,.13,black);
       face([x-.23,y,a],[x-.23,v,b],[x+.23,v,b],[x+.23,y,a],dark);
       for(const h of [0,.646])bar(x,y-h,a,x,v-h,b,.144,cream,6);
       const f=x+.142*s;
       const A=[f,y,a],B=[f,v,b],C=[f,v-.646,b],D=[f,y-.646,a];
       if(s>0)face(A,B,C,D,iron);else face(B,A,D,C,iron);
       if(j%2===1)bar(x+s*.16,y-.344,a,x+s*.226,y-.344,a,.09,bronze,8)
     }
   }
   // Kerb, bluestone cap and painted iron coping.
   const span=s<0?110.53:136;
   box(x,10.563,span*.5-59,.392,.198,span,stone);
   for(const y of [10.715,11.597])box(x,y,span*.5-59,.289,.124,span,iron);
   box(x,11.686,span*.5-59,.336,.068,span,bronze);
   box(s*14.362,10.343,-53,1.658,.303,212,tile);
   box(s*12.04,10.321,-53,3.01,.358,212,tile);
   box(s*10.51,10.38,-53,.322,.248,212,cap);
   for(let i=0;i<(s<0?44:54);i++){
     const z=-57.24+i*2.48667;
     box(x,11.149,z,.224,.981,.127,iron);
     box(x,11.42,z,.26,.15,.18,0x647873);
     for(let j=0;j<6;j++){
       const x0=x+.014*s,b=z+(j+.5)*.41444;
       box(x0,11.084,b-.208,.095,.797,.059,iron);
       for(let k=-1;k<=1;k+=2){
         bar(x0,11.344,b+.197*k,x0,11.496,b+.142*k,.046,iron,5);
         bar(x0,11.496,b+.142*k,x0,11.531,b,.046,iron,5)
       }
     }
   }
 }
 for(let i=0;i<=3;i++){
   const z=-57.24+i*44.76;
   box(0,4.436,z,29.93,9,3.34,stone);
   for(const s of [-1,1]){
     const x=s*14.78;
     turn(x,-.84,z,[[0,2.32],[2.74,2.32],[3.05,1.88],[3.15,1.88],[3.15,1.526],[8.72,1.526],[8.91,1.64],[9.23,1.64],[9.29,1.853],[9.586,1.853],[9.61,1.53],[11.302,1.53]],stone,12,1.17);
     for(let k=0;k<12;k++){
       const y=2.286+.496*k;
       turn(x,y,z,[[0,1.53],[.055,1.53]],0x554e4c,12,1.17)
     }
     box(s*16.22,7.9,z,.267,1.756,1.742,bronze);
     box(s*16.27,7.9,z,.255,1.45,1.473,0x193e4a)
   }
 }
 return finish()
}
