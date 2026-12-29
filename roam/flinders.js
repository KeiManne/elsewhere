import {kiosks} from './kiosk.js';
import {masonry,lamp,glass,sign} from './civic.js';
import {floor,clocks} from './riverWalk.js';
const {PI,cos,sin,sqrt}=Math;
const brass=0xc59a48,ochre=0xca843b,lemon=0xffcc77,shade=0x86492f,stone=0xe5a651;
const brick=0x9a4930,iron=0x2a2922,lime=0xf1ce91,copper=0x497060,slate=0x2e3b38;
const gold=0x985b2e,salt=0xe0d6bd,basalt=0x695650,pane=glass+0x1b2a27;
const rot=3*PI/4;
// Surface numbers 48 to 50 are shared with the station pass in yarraLight.
const tread=0x30000000,bronze=0x31000000,ashlar=0x32000000,bronzed=bronze+0xc6914c;
export function front(x,y,z){
 return [clocks.x+(z-x)*Math.SQRT1_2,floor+y,clocks.z-(z+x)*Math.SQRT1_2]
}

// Build the ribs as tapered ribbons over the copper shell. They are
// visible in the view from Swanston Street even before the clocks are.
function dome(m,x,z,h,r,ribs){
 const {turn,face,bar}=m;
 const tiers=[[0,1.015],[.04,1.037],[.104,1.038],[.116,1.002],[.25,.989],[.402,.952],[.537,.893],[.681,.79],[.792,.675],[.879,.556],[.975,.386],[1.02,.259],[1.04,.16]];
 turn(x,h,z,[[-.23*r,.94*r],[-.19*r,1.01*r],[-.12*r,.964*r],[0,.964*r],[.038*r,1.048*r]],ochre,16);
 turn(x,h,z,tiers.map(([dy,q])=>[dy*r,q*r]),copper,2*ribs);
 for(let i=0;i<ribs;i++){
   const a=i*2*PI/ribs,b=a+.011;
   let u,v;
   for(const [dy,q] of tiers){
     const d=(q+.003)*r;
     const A=[x+sin(a)*d,h+dy*r,z+cos(a)*d],B=[x+sin(b)*d,h+dy*r,z+cos(b)*d];
     if(u)face(u,v,B,A,i%5===0?0x6c7055:0xa4af80);
     u=A;v=B
   }
 }
 turn(x,h+r,z,[[0,.204*r],[.052*r,.23*r],[.093*r,.116*r],[.195*r,.116*r,iron],[.23*r,.152*r],[.259*r,.121*r],[.298*r,.12*r],[.375*r,.044*r],[.474*r,.008*r,brass]],slate,10);
 if(r>5){
   for(let i=0;i<8;i++){
     const a=PI*.125+i*PI/4;
     const A=x+.134*r*sin(a),B=z+.134*r*cos(a);
     bar(A,h+r*1.057,B,A,h+r*1.221,B,.087,brass,6);
     const u=sin(a),v=cos(a);
     bar(x+.922*r*u,h+.185*r,z+.922*r*v,x+1.031*r*u,h+.185*r,z+1.031*r*v,.639,slate,12);
     bar(x+1.031*r*u,h+.185*r,z+1.031*r*v,x+1.058*r*u,h+.185*r,z+1.058*r*v,.453,iron,12)
   }
   bar(x,h+r*1.39,z,x,h+r*1.922,z,.05,brass)
 }
}

// Vertical bands, deep jambs and recessed panes read from both wings.
function fanlight(m,x,y,z,r,tint=ochre,n=10){
 const {face,box}=m;
 for(let i=0;i<n;i++){
   const a=i*PI/n,b=(i+1)*PI/n;
   const P=(t,q,w)=>[x+cos(t)*q,y+sin(t)*q,z+w];
   face([x,y,z],P(a,r,0),P(b,r,0),null,pane);
   face(P(a,r,.21),P(a,r+.151,.21),P(b,r+.151,.21),P(b,r,.21),i%2?tint:stone);
   face(P(a,r,0),P(a,r,.21),P(b,r,.21),P(b,r,0),gold)
 }
 box(x,y,z+.036,2*r+.29,.095,.148,iron)
}
function bay(m,x,z,w,h,expensive){
 const {box}=m;
 const r=w*.333;
 box(x,2.51,z+.044,w*.854,3.89,.113,0x382820);
 box(x,8.262,z+.123,2*r,6.185,.153,pane);
 fanlight(m,x,11.32,z+.221,r,lemon);
 box(x,5.252,z+.244,w*.818,.229,.6,lemon);
 for(const k of [-1,1]){
   box(x+k*w*.425,9.671,z+.269,w*.132,9.928,.61,stone);
   box(x+k*w*.425,13.925,z+.37,w*.176,.569,.74,lemon);
   box(x+k*w*.425,11.34,z+.334,w*.164,.219,.691,ochre);
   box(x+k*w*.425,5.98,z+.323,w*.147,1.21,.628,ochre);
   if(expensive){
     box(x+k*r*.366,9.12,z+.268,.119,7.524,.156,iron);
     box(x+k*w*.425,9.32,z+.596,.096,5.131,.093,lemon)
   }
 }
 for(const [y,b,col] of [[6.92,.144,iron],[8.657,.27,ochre],[9.04,.35,stone],[10.16,.082,iron]])
   box(x,y,z+.248,w*.736,b,.167,col);
 box(x,14.375,z+.312,w,.382,.731,ochre);
 box(x,14.744,z+.385,w,.252,.935,lemon);
 box(x,h-.312,z+.31,w,.197,.845,lemon)
}
function corner(T,scene,m){
 const {at,box,bar,face,turn}=m;
 at(clocks.x,floor,clocks.z,rot);
 box(0,11.88,-9.84,16.4,11.985,15.72,ochre);
 // Shaded concourse inside the outer arch.
 box(0,7.383,-1.947,11.63,4.012,.137,0x181713);
 box(0,2.947,-14.288,16.179,6.41,.367,0x251c19);
 box(0,.664,-7.726,13,1.552,14.284,0x3000000+0x847265);
 box(0,5.646,-7.171,13.72,.342,13.7,0x78623c);
 for(const s of [-1,1]){
   box(s*5.78,3.43,-7,1,4.26,14,ashlar+0x94643a);
   box(s*5.27,1.82,-7,.128,.763,13.95,0x26443e);
   box(s*5.193,2.22,-7,.043,.045,13.99,bronzed);
   for(let j=0;j<5;j++){
     box(s*5.223,3.33,-1.91-j*2.5,.223,3.62,.301,lemon);
     box(s*5.22,3.421,-3.16-j*2.5,.133,1.75,1.426,j%3===2?lamp+0xf4c79c:pane)
   }
 }
 for(let k=0;k<6;k++){
   const z=-1.28-2.283*k;
   box(0,5.298,z,10.607,.31,.22,iron);
   for(let j=-1;j<=1;j++){
     box(j*3.41,5.061,z,1.98,.104,.352,brass);
     box(j*3.41,5.012,z,1.851,.072,.283,lamp+0xffdb96)
   }
 }
 for(let i=-5;i<=5;i++){
   const x=.937*i;
   box(x,3.442,-13.973,.782,3.219,.18,pane);
   box(x,3.395,-13.764,.106,4,.16,0x261a11);
   box(x,3.893,-7.579,.832,.733,.197,0x101417);
   box(x,4.873,-7.579,.048,1.29,.065,iron);
   box(x,3.893,-7.47,.799,.688,.037,0x101317);
   box(x,1.939,-1.922,.192,.962,1.118,0x2d000000+0x395554);
   box(x,2.423,-1.922,.226,.111,1.154,0x2b000000+0xb5af99);
   box(x,1.553,-1.927,.208,.188,1.15,iron);
   box(x,2.084,-1.353,.158,.431,.032,iron);
   box(x,2.084,-1.331,.107,.072,.017,bronzed);
   box(x,2.548,-1.669,.199,.17,.329,0x1d272b);
   box(x,2.546,-1.491,.167,.14,.034,0x102018);
   // Recessed tap target and a directional signal that can be read
   // without relying on a red/green difference.
   turn(x,2.631,-1.578,[[0,.078],[.009,.078],[.009,.064,0xf6bf2d],[.008,.059],[.008,0]],iron,12);
   for(const k of [-1,1]){
     if(i%3)bar(x+k*.048,2.531,-1.468,x,2.578,-1.468,.013,lamp+0x77fb88,4);
     else bar(x+k*.035,2.509,-1.468,x-k*.035,2.579,-1.468,.011,lamp+0xff3b0b,4)
   }
   if(i%3)box(x,2.534,-1.467,.021,.077,.018,lamp+0x77fb88);
   box(x+.468,1.926,-1.949,.728,.667,.049,glass+0x254241);
   box(x+.468,1.652,-1.91,.656,.025,.046,0x2b000000+0xadb8af);
   box(x+.468,1.96,-1.91,.591,.049,.067,brass)
 }
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 sign(T,scene,...front(0,3.893,-7.441),10.307,.667,rot,timetable,compact?512:1024);
 for(let i=-2;i<=2;i++)box(i*2.074,1.413,-1.48,.281,.046,1.558,0x99894a);
 for(let i=0;i<8;i++){
   const z=4.084-i*.389,y=.182*(i+1);
   box(0,y*.5,z-.199,12.625,y,.398,tread+0x807d78);
   box(0,y-.029,z-.084,12.622,.052,.206,tread+0xaca495);
   box(0,y-.012,z+.009,12.621,.016,.018,bronze+0xb89258);
   box(0,y+.001,z-.039,12.605,.008,.069,i===7?0xf1b739:0xd4caae);
   for(const d of [.026,.057])box(0,y+.006,z-d,12.608,.004,.008,0x463f3a);
   if(i===7||!i)box(0,y+.003,z-.211,12.6,.01,.212,0x2c000000+0xd5a54f)
 }
 box(0,.728,-.78,12.722,1.456,3.584,tread+0x827a6f);
 for(const s of [-1,1]){
   for(const x of [1.71,5.72]){
     // Each foot lands on a tread. The rail drops by one riser per going.
     const height=z=>2.403-(z-1.166)*.182/.389;
     const X=x*s;
     bar(X,height(.983),.983,X,height(3.958),3.958,.042,bronzed,12);
     for(const k of [0,2,5,7]){
       const z=1.166+.389*k,y=1.456-.182*k,h=height(z)-y;
       turn(X,y,z,[[0,.102],[.027,.102],[.044,.073,bronzed],[.065,.052],[.178,.044],
         [.19,.051,bronzed],[.207,.043,bronzed],[h-.133,.032],[h-.126,.046,bronzed],[h-.096,.046,bronzed],[h-.053,.057],[h,.036,bronzed]],iron,8)
     }
     for(const z of [.983,3.958]){
       const y=height(z);
       turn(X,y-.087,z,[[0,.002],[.019,.054],[.059,.069],[.102,.071],[.135,.061],[.155,.038],[.163,.001]],bronzed,10)
     }
   }
   box(7.336*s,8.971,-1.178,3.112,17.942,2.36,ashlar+stone);
   box(s*7.69,.841,.126,2.514,1.686,.738,tread+basalt);
   box(s*7.69,1.705,.156,2.593,.145,.776,ashlar+0xe5b472);
   box(s*7.69,1.596,.172,2.576,.066,.732,bronzed);
   box(s*5.89,3.313,.219,.26,1.203,.208,iron);
   box(s*5.89,3.313,.373,.187,1.071,.136,lamp+0xffcf79);
   for(const y of [2.766,2.891,3.739,3.859])box(s*5.89,y,.333,.248,.048,.256,bronzed);
   for(let k=0;k<13;k++){
     box(s*7.01,1.945+.71*k,.014,2.625,.678,.232,k%3===0?0xde9a48:stone)
   }
   box(s*7.341,10.084,.306,1.57,15.96,.636,stone);
   for(const r of [-.642,.642])box(s*7.34+r,10.17,.664,.175,14.838,.145,lemon);
   for(const [y,w,h] of [[1.86,2.279,.326],[2.235,2.06,.426],[5.22,1.823,.203],[11.285,1.986,.214],[16.43,1.82,.342],[16.79,2.089,.317],[17.233,2.316,.604]])
     box(s*7.34,y,.49,w,h,.917,lemon);
   // Posters sit between the carved bands on the two piers.
   sign(T,scene,...front(7.34*s,9.584,.78),1.22,12.53,rot,(ctx,w,h)=>{
     ctx.fillStyle='#f5eee2';ctx.fillRect(0,0,w,h);
     const inks=['#80446b','#008c89','#de543a','#c48631','#1e4564'];
     for(let j=0;j<8;j++){
       ctx.fillStyle=inks[(j+(s>0?1:0))%5];ctx.beginPath();
       ctx.arc(w*.5,w*(.61+j*.735),w*.337,0,PI*2);ctx.fill()
     }
     ctx.translate(w*.34,h*.958);ctx.rotate(-PI/2);ctx.fillStyle='#47332a';
     ctx.font='bold '+w*.361+'px Arial';ctx.fillText('MELBOURNE',0,w*.305)
   },80)
 }
 // Upper fan window, arch stones, keystone and relief.
 const radius=5.686,axis=5.437;
 for(let i=0;i<40;i++){
   const a=i*PI/40,b=(i+1)*PI/40;
   const V=(t,r,w)=>[cos(t)*r,axis+r*sin(t),w];
   const flat=t=>[cos(t)*(radius+.672),12.427,.095];
   face(V(a,radius+.67,.099),flat(a),flat(b),V(b,radius+.67,.099),stone);
   face([0,axis,-.601],V(a,radius,-.601),V(b,radius,-.601),null,pane);
   face(V(a,radius,-1.22),V(a,radius,.581),V(b,radius,.581),V(b,radius,-1.22),gold);
   const shift=i%4===2?.03:0;
   face(V(a,radius,.58),V(a,radius+.62,.58),V(b,radius+.62,.58),V(b,radius,.58),i%2?lemon:stone);
   face(V(a,radius+.62,.58),V(a,radius+.67,.02),V(b,radius+.67,.02),V(b,radius+.62,.58),shade);
   face(V(a,radius,.586),V(a,radius+.62,.586),V(a+.004,radius+.62,.586),V(a+.004,radius,.586),gold);
   for(const [r,z,width,colour] of [[radius+.728,.268,.074,brass],[radius-.095,.249,.125,shade],[radius-.293,-.321,.074,iron]]){
     bar(...V(a,r,z+shift),...V(b,r,z+shift),width,colour,6,width,false)
   }
 }
 for(let i=-8;i<=8;i++){
   const x=i*.662,h=sqrt((radius-.29)**2-x*x);
   box(x,axis+h*.5,-.468,.066,h,.104,iron)
 }
 for(const y of [6.11,7.56,8.98]){
   box(0,y,-.411,2*sqrt((radius-.25)**2-(y-axis)**2),.088,.133,iron)
 }
 box(0,11.459,.625,.737,1.298,.451,lemon);
 turn(0,10.954,.913,[[0,.007],[.507,.223],[.71,.263],[1.115,.011]],brass,8,.38);
 box(0,12.077,-.817,13.315,1.103,1.85,stone);
 box(0,12.478,.224,13.44,.422,.612,lemon);
 box(0,14.685,-.891,13.194,3.911,1.132,brick);
 for(let i=-2;i<=2;i++){
   const x=i*2.22;
   box(x,14.876,-.243,1.996,2.781,.174,pane);
   box(x,14.836,-.033,.094,2.683,.124,iron);
   for(const y of [13.911,15.352])box(x,y,-.013,1.963,.076,.089,iron);
   box(x,13.057,.154,2.08,.416,.472,stone)
 }
 for(let i=-2;i<=3;i++){
   const x=i*2.218-1.109;
   turn(x,13.131,.17,[[0,.377],[.379,.327],[.46,.236],[2.548,.199],[2.682,.32],[2.968,.407],[3.27,.389]],lemon,9)
 }
 for(const [y,w,h,z] of [[16.332,17,.48,.28],[16.827,17.97,.617,.464],[17.192,18.591,.235,.812]]){
   box(0,y,0,w,h,2*z+.577,lemon)
 }
 face([-9.21,17.26,1.044],[9.21,17.26,1.044],[0,21.542,1.044],null,ochre);
 for(const s of [-1,1]){
   for(const [h,d,r,col] of [[17.35,1.014,.328,lemon],[17.041,1.314,.116,stone],[16.724,1.096,.118,gold]])
     bar(9.31*s,h,d,0,h+4.38,d,r,col,5);
   for(let j=1;j<=18;j++)box((j*.47)*s,20.952-j*.218,1.146,.145,.246,.228,brass)
 }
 bar(0,18.355,.903,0,18.355,1.353,1.363,brass,36);
 bar(0,18.355,1.36,0,18.355,1.39,1.183,iron,36);
 const mainDial=sign(T,scene,...front(0,18.355,1.42),2.279,2.279,rot,(ctx,w)=>dial(ctx,w,18,22,true,0),256);
 mainDial.material.map.userData.keepCanvas=true;
 sign(T,scene,...front(0,6.536,-.256),10.681,.802,rot,(ctx,w,h)=>{
   ctx.fillStyle='#18211c';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#ecd092';ctx.textAlign='center';ctx.font='bold '+h*.679+'px Georgia';
   ctx.fillText('F L I N D E R S   S T R E E T   S T A T I O N',w/2,h*.722,w*.953)
 },1024);
 box(0,5.47,-.433,11.368,1.315,.687,iron);
 for(let i=-5;i<=5;i++){
   const x=i*10.811/11;
   // Recess the face within a rolled metal lip, so the rim masks the
   // edge of the dial as the player walks beneath the clocks.
   bar(x,5.655,-.114,x,5.655,.156,.418,iron,20);
   const rim=[[.425,.032],[.414,.103],[.376,.174],[.376,.208],[.361,.223],[.337,.223],[.324,.206],[.321,.159]];
   const arc=a=>rim.map(([r,z])=>[x+r*cos(a),5.655+r*sin(a),z]);
   let last=arc(0);
   for(let k=1;k<=28;k++){
     const next=arc(k*PI/14);
     for(let j=1;j<rim.length;j++)face(last[j-1],next[j-1],next[j],last[j],j===3||j===7?iron:j===1?gold:bronzed);
     last=next
   }
 }
 for(const y of [4.814,5.136,6.118])box(0,y,.136,10.91,.036,.119,bronzed);
 sign(T,scene,...front(0,5.452,.167),10.811,1.277,rot,board,compact?1024:2048);
 at(0,0,0);
 turn(-38.103,27.11,-182.901,[[0,8.34],[3.968,8.34],[4.109,8.81],[4.48,8.84],[4.61,8.64]],stone,8,1,PI*.125);
 dome(m,-38.103,-182.901,31.72,8.74,38);
 for(let i=0;i<22;i++){
   const a=i*PI/11,x=-38.103+8.86*sin(a),z=-182.901+8.86*cos(a);
   turn(x,31.82,z,[[0,.192],[.78,.113],[.967,.21],[1.37,.05]],slate,6);
   for(const h of [32.066,32.518])bar(x,h,z,-38.103+8.86*sin(a+PI/11),h,-182.901+8.86*cos(a+PI/11),.062,slate,5)
 }
 return mainDial
}

export function clockAngles(hour,minute,second=0){
 const s=((second%60)+60)%60;
 const m=(((minute+s/60)%60)+60)%60;
 const h=(((hour+m/60)%12)+12)%12;
 return {hour:h/12*2*PI,minute:m/60*2*PI,second:s/60*2*PI}
}

export function dial(ctx,w,hour,minute,dark=true,second=null){
 ctx.save();ctx.translate(w*.5,w*.5);ctx.scale(w,w);
 const ink=dark?'#f9ebc9':'#352416';
 ctx.fillStyle=dark?'#1c251f':'#f6e5bd';
 ctx.beginPath();ctx.arc(0,0,.481,0,PI*2);ctx.fill();
 ctx.fillStyle=ink;
 for(let i=0;i<60;i++){
   const h=i%5?.046:.088;
   ctx.fillRect(-.007,.448-h,.015,h);
   ctx.rotate(PI/30)
 }
 const angles=clockAngles(hour,minute,second??0);
 for(const [angle,width,len] of [[angles.hour,.042,.265],[angles.minute,.026,.384]]){
   ctx.save();ctx.rotate(angle);
   ctx.beginPath();
   ctx.moveTo(-width*.5,.068);ctx.lineTo(-width*.34,-len*.84);ctx.lineTo(0,-len);
   ctx.lineTo(width*.34,-len*.84);ctx.lineTo(width*.5,.068);ctx.closePath();
   ctx.fill();ctx.restore()
 }
 if(second!==null){
   ctx.save();ctx.rotate(angles.second);
   ctx.fillStyle=dark?'#e8b45c':'#8a451c';
   ctx.fillRect(-.006,-0.402,.012,.494);
   ctx.restore()
 }
 ctx.fillStyle=dark?'#d9ab5b':'#54371d';
 ctx.beginPath();ctx.arc(0,0,.028,0,PI*2);ctx.fill();
 ctx.restore()
}
const departures=['LILYDALE','BELGRAVE','GLEN WAVERLEY','ALAMEIN','FRANKSTON','SANDRINGHAM','CRANBOURNE','PAKENHAM','WERRIBEE','WILLIAMSTOWN','SUNBURY'];
function timetable(ctx,w,h){
 const cell=w/11;
 ctx.textAlign='left';
 for(let i=0;i<departures.length;i++){
   const x=cell*(i+.122),minute=27+(i*7)%29;
   ctx.fillStyle='#ffbe55';ctx.font='bold 13px monospace';ctx.fillText('18:'+minute,x,h*.248);
   ctx.fillStyle='#9ce8bd';ctx.fillText(String(i+1),x+cell*.586,h*.248);
   ctx.fillStyle='#ffe9ab';ctx.font='bold 11px Arial';ctx.fillText(departures[i],x,h*.495,cell*.76);
   ctx.fillStyle='#7a8076';ctx.fillRect(x,h*.59,cell*.75,1);
   ctx.font='9px Arial';ctx.fillStyle='#d3e2da';ctx.fillText(i%3?'All stations':'Via City Loop',x,h*.81,cell*.76)
 }
}
function board(ctx,w,h){
 const cell=w/11;
 ctx.fillStyle='#1b221f';ctx.fillRect(0,h*.757,w,h*.235);
 ctx.font='bold '+cell*.101+'px Arial';ctx.textAlign='center';
 for(let i=0;i<11;i++){
   ctx.save();ctx.translate(cell*(i+.157),h*.08);dial(ctx,cell*.686,18,27+(i*7)%29,false);
   const r=cell*.343;
   const grad=ctx.createRadialGradient(r,r,cell*.178,r,r*1.17,r);
   grad.addColorStop(0,'#93521a00');grad.addColorStop(.81,'#93521a20');grad.addColorStop(1,'#471c04b3');
   ctx.fillStyle=grad;ctx.beginPath();ctx.arc(r,r,r*.962,0,2*PI);ctx.fill();
   ctx.restore();
   ctx.fillStyle='#ffde77';ctx.fillRect(i*cell+2,h*.788,cell-4,h*.179);
   ctx.fillStyle='#131915';ctx.fillText(departures[i],(i+.5)*cell,h*.908,cell*.955)
 }
}
export function* station(T,scene,mat,panes){
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const a=masonry(T,scene,mat);
 const mainDial=corner(T,scene,a);
 a.finish();yield;
 const trim=masonry(T,scene,mat),{at,box,bar,turn}=trim;
 // The short bays on either side of the steps are wider and have their
 // own domes. The long frontage runs downhill towards Elizabeth Street.
 for(const side of [-1,1]){
   const [x,y,z]=front(11.5*side,0,-.976);
   at(x,y,z,rot);
   box(0,8.02,-3.766,6.793,16.04,7.52,ochre);
   bay(trim,0,0,6.38,16,true);
   box(0,.817,.19,6.666,1.633,.57,basalt);
   for(const k of [-1,1])box(.889*k,3.273,.132,1.53,2.781,.21,pane);
   box(0,4.076,.808,6.924,.206,1.814,slate);
   box(0,4.032,1.721,6.944,.381,.171,iron);
   box(0,4.191,1.834,6.928,.051,.057,brass);
   for(const s of [-1,1]){
     turn(s*2.714,16.46,.412,[[0,.451],[.836,.331],[.972,.247],[1.17,.311],[1.832,.16],[2.29,.0]],lemon,7);
     box(2.044*s,2.8,.157,.711,4.192,.436,lemon);
     for(let j=0;j<11;j++)box(2.711*s,6.37+j*.654,.559,1.811,.574,.342,j%4?stone:lemon)
   }
   for(let j=0;j<9;j++)box((j-4)*.717,16.37,.292,.233,1.021,.3,lemon);
   box(0,16.967,-1.97,6.988,.271,5.056,lemon);
   dome(trim,.04, -3.113,17.03,3.33,18)
 }
 at(-39.4,floor,-195.613,PI);
 box(126,7.905,-6.871,228,15.81,13.6,brick);
 box(121.309,8.153,-1.842,237.49,16.31,3.225,brick);
 for(let i=0;i<54;i++){
   const x=i*4.35+4.4;
   if(i<18||i%3===0)bay(trim,x,.022,4.35,16.11,i<7);
   else{
     box(x,8.467,0,3.59,7.92,.33,pane);
     box(x,8.161,.192,3.59,.27,.116,ochre);
     box(x,8.313,.204,.16,7.79,.132,ochre)
   }
   box(x,2.366,-.082,3.91,4.763,.235,iron);
   if(i%5===1){
     box(x,15.988,-1.96,7.27,3.315,5.4,ochre);
     box(x,17.564,-1.78,7.798,.279,6.28,lemon);
     dome(trim,x,-2.46,17.858,2.958,10)
   }
 }
 for(const h of [4.506,14.364,15.297,16.081]){
   box(120,h,.226,239.114,.321,.689,lemon);
   box(120,h-.271,.241,239.114,.181,.774,ochre)
 }
 box(119.69,4.269,2.037,231.84,.353,4.846,slate);
 box(119.69,4.289,4.461,231.87,.412,.178,brass);
 for(let j=0;j<40;j++){
   const x=5.39+j*5.821;
   bar(x,4.223,4.197,x,0,4.197,.096,slate,6);
   if(j<13)box(x,4.071,2.579,2.384,.067,.25,lamp+0xffeebc)
 }
 // The clock tower at Elizabeth Street.
 at(-220.38,floor,-191.7);
 box(0,14.5,0,8.573,29,9.281,ochre);
 for(const h of [17,20.22,27,28.464,29.557])box(0,h,0,9.171,.47,10.002,lemon);
 let towerDial;
 for(const s of [-1,1]){
   bar(4.177*s,23.86,0,4.58*s,23.86,0,2.712,iron,24);
   const faceDial=sign(T,scene,-220.38-4.619*s,floor+23.86,-191.7,5.039,5.039,-s*PI/2,(c,w)=>dial(c,w,18,22,false),128,'Elizabeth tower clock');
   if(!towerDial){towerDial=faceDial;towerDial.material.map.userData.keepCanvas=true}
   for(const k of [-1,1])turn(3.98*k,29.41,s*4.081,[[0,.61],[1,.47],[1.75,.348],[3,.012]],stone,7)
 }
 turn(0,29.31,0,[[0,5.23],[.54,5.28],[2.26,3.652,copper],[2.63,3.46],[4.37,2.087,copper],[7.122,.61],[9.81,.038]],slate,8);
 trim.finish();yield;
 const platform=masonry(T,scene,mat),b=platform.box;
 b(-35.762,8.214,-166.968,22.55,16.43,15.47,brick);
 b(-25.34,8.989,-117.52,20.202,17.978,100.731,0x7a5843);
 b(-25.19,13.387,-117.517,20.946,6.072,100.766,0x293c36);
 b(-25.16,17.787,-117.36,21.603,.578,101.497,slate);
 b(-22.271,9.359,-118,18.34,1.993,101.7,0x765d4b);
 b(-14.128,15.571,-115.677,3.111,.273,103.142,slate);
 kiosks(T,scene,platform,panes);yield;
 platform.finish();
 // Canopies and the railway viaduct visible from the riverside.
 const viaduct=masonry(T,scene,mat),vb=viaduct.box;
 for(let j=0;j<6;j++){
   const z=-161+j*12.13;
   vb(-166.54,7.981,z,258.69,.783,6.279,basalt);
   for(const s of [-1,1]){
     const y=11.371;
     vb(-166.841,y,z+2.53*s,261.69,.31,5.036,j%3?0x73624f:0xbba17b);
     vb(-167,y-.422,z+4.985*s,262,.662,.204,0xb7b1a0);
     for(let k=0;k<16;k++)vb(-44-16*k,9.808,z+2.29*s,.155,3.619,.155,iron)
   }
 }
 viaduct.finish(!compact);
 const mainMap=mainDial.material.map,towerMap=towerDial.material.map;
 let lastSec=-1,lastMin=-1;
 // Advance the station clocks gently from Melbourne dusk (18:22).
 return (time,p,reduced=false)=>{
   const total=18*3600+22*60+Math.max(0,time);
   const sec=Math.floor(total),minute=Math.floor(sec/60);
   const hour=Math.floor(minute/60)%24,minPart=minute%60,secPart=sec%60;
   const mainTick=reduced?minute:sec;
   if(mainTick!==lastSec&&(!p||(p.x-clocks.x)**2+(p.z-clocks.z)**2<135*135)){
     lastSec=mainTick;
     const canvas=mainMap.image,ctx=canvas?.getContext?.('2d');
     if(ctx){
       ctx.clearRect(0,0,canvas.width,canvas.height);
       dial(ctx,canvas.width,hour,minPart,true,reduced?null:secPart);
       mainMap.needsUpdate=true
     }
   }
   if(minute!==lastMin){
     lastMin=minute;
     const canvas=towerMap.image,ctx=canvas?.getContext?.('2d');
     if(ctx){
       ctx.clearRect(0,0,canvas.width,canvas.height);
       dial(ctx,canvas.width,hour,minPart,false);
       towerMap.needsUpdate=true
     }
   }
 }
}
