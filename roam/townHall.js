import {floor} from './riverWalk.js';
import {masonry,sign,glass,lamp} from './civic.js';

const {PI,cos,sin}=Math;
const sandstone=0xb29772,cream=0xd8c29a,stone=0xac9272,slate=0x443b38;
const bronze=0x514234,iron=0x303331,deep=0x261c16,brass=0xd7a34c,base=0x615751;
const grey=0x86725e,sash=0x705944,pane=glass+0x241d18,gold=lamp+0xffd985;
const red=0xbb201d;
const middle=-487.854,front=20.19;
function arch(m,x,y,z,r,h,colour,frame,trim=.176){
 const {box,face}=m;
 const head=y+h-r;
 face([x-r,y,z],[x+r,y,z],[x+r,head,z],[x-r,head,z],colour);
 for(const s of [-1,1])box(x+s*(r+trim*.5),(head+y)*.5,z,trim,h-r,trim*1.4,frame);
 const point=(t,d,b)=>[x+cos(t)*d,head+sin(t)*d,z+b];
 for(let i=0;i<12;i++){
   const u=i*PI/12,v=u+.2618;
   face(point(u,r,0),point(v,r,0),[x,head,z],null,colour);
   face(point(u,r,trim*.64),point(u,r+trim,trim*.64),point(v,r+trim,trim*.64),point(v,r,trim*.64),frame);
   face(point(u,r,-.017),point(u,r,trim*.64),point(v,r,trim*.64),point(v,r,-.017),grey)
 }
 box(x,y+h+trim*.33,z+trim*.735,trim*1.271,trim*1.998,trim,cream)
}

function balcony(m,x,y,z,w){
 const {box}=m;
 box(x,y,z,w,.312,.869,stone);
 box(x,y+.942,z+.361,w,.123,.211,cream);
 for(let i=0;i<w/.298;i++)box(x-w*.5+i*.298+.117,y+.503,z+.309,.115,.823,.145,sandstone)
}
function railing(m,x,y,z,w,ink){
 const {box}=m;
 box(x,y+.617,z,w,.066,.081,ink);
 for(let i=0;i<w/.474;i++)box(x-w*.5+i*.474,y+.303,z,.046,.664,.063,ink)
}

function colonnade(m){
 const {box,face,bar,turn}=m;
 for(let i=-2;i<=2;i++){
   const x=3.761*i;
   box(x,2.642,6.116,1.562,5.271,1.353,base);
   for(let k=0;k<7;k++)box(x,.364+k*.634,6.156,1.685,.522,1.41,grey);
   box(x,.181,6.101,1.937,.362,1.923,base);
   box(x,5.072,6.11,1.973,.387,1.684,cream);
   turn(x,5.221,6.11,[[0,.883],[.309,.833],[.398,.669],[.552,.689],[.654,.608],
     [9.326,.525],[9.441,.633],[9.517,.563],[10.361,.816],[10.591,.874]],sandstone,12);
   for(let j=0;j<11;j++){
     const t=j*PI*2/11;
     const a=x+.589*cos(t),b=6.11+.589*sin(t);
     bar(a,14.738,b,a+.196*cos(t),15.517,b+.198*sin(t),.107,stone,4,.203)
   }
   for(const [y,w,h,ink] of [[15.778,1.775,.166,cream],[15.965,1.607,.244,stone]])
     box(x,y,6.11,w,h,w,ink);
   if(i===2)continue;
   const u=x+1.881;
   arch(m,u,.067,.514,1.24,4.844,pane,sandstone);
   for(const d of [-1,1]){
     const h=u+d*.501;
     box(h,1.64,.697,.989,3.282,.193,bronze);
     box(h,1.964,.816,.826,2.183,.069,glass+0x453224);
     box(h,1.276,.865,.626,.082,.056,brass)
   }
   box(u,4.707,5.617,2.977,1.307,1.776,grey);
   box(u,4.087,6.05,2.731,.081,1.172,deep);
   box(u,4.022,6.124,1.263,.052,.193,gold);
   box(u,5.289,6.128,3.11,.341,1.226,cream);
   box(u,7.132,5.934,2.466,3.32,.383,stone);
   arch(m,u,5.199,6.134,1.095,2.931,deep,sandstone,.139);
   box(u,5.934,6.215,2.214,1.46,.218,stone);
   balcony(m,u,8.584,6.186,2.722);
   box(u,12.64,4.792,3.061,6.16,.361,pane);
   for(const side of [-1,1])box(u+.954*side,12.634,5.016,.112,6.183,.151,bronze);
   box(u,12.627,5.127,2.542,5.199,.052,red);
   for(let j=0;j<6;j++){
     const a=j*PI/3,dx=.737*cos(a),dy=1.483*sin(a);
     bar(u,12.755,5.175,u+dx,12.755+dy,5.176,.163,0xffbd7b,3,.024)
   }
 }
 box(0,5.172,3.011,16.21,.532,5.115,grey);
 for(const [y,d,w,ink] of [[16.194,.624,17.56,stone],[16.563,.134,18.13,cream],[16.989,.69,17.858,sandstone],[17.409,.147,18.447,cream],[17.675,.244,18.911,grey]])
   box(0,y,3.211,w,d,7.979,ink);
 for(let i=-25;i<=25;i++)box(i*.353,17.501,7.247,.194,.218,.23,cream);
 face([-9.519,17.72,7.048],[9.519,17.72,7.048],[0,21.498,7.048],null,grey);
 face([-7.019,18.174,7.079],[7.019,18.174,7.079],[0,20.772,7.079],null,slate);
 for(const s of [-1,1]){
   bar(0,21.413,7.057,9.79*s,17.721,7.057,.406,cream,4);
   bar(0,20.94,7.124,8.84*s,17.632,7.124,.209,stone,4);
   face([0,21.478,7.1],[s*9.533,17.72,7.1],[s*9.533,17.72,-.2],[0,21.478,-.2],slate);
   for(let j=1;j<=19;j++)box(.451*j*s,21.178-j*.171,7.313,.195,.175,.211,sandstone)
 }
 box(0,18.469,7.082,1.68,1.406,.34,stone);
 bar(0,18.897,7.054,0,18.897,7.443,.593,brass,12)
}

function streetWall(m,width,simple){
 const {box}=m;
 box(0,8.153,-.262,width,16.434,.915,sandstone);
 const n=12,bay=width/n;
 for(let i=0;i<n;i++){
   const x=(i-n*.5+.5)*bay;
   if(!simple&&i>=4&&i<8)continue;
   const left=x-.5*bay;
   box(x,2.165,.293,bay,4.449,.396,base);
   box(x,2.162,.525,bay*.56,2.781,.106,pane);
   box(x,2.175,.603,.074,2.858,.107,sash);
   box(x,3.713,.619,bay*.68,.184,.316,grey);
   for(let k=0;k<7;k++)box(left,.336+.595*k,.601,.731,.516,.492,grey);
   box(left,4.391,.5,.961,.468,.955,cream);
   box(left,9.88,.389,.629,11.21,.668,stone);
   for(const [b,h] of [[5.063,2.81],[8.871,5.064]]){
     arch(m,x,b,.302,1.045,h,pane,stone,.22);
     for(const s of [-1,1])box(x+s*.434,b+h*.465,.387,.089,h*.937,.159,sash);
     box(x,b+h-.924,.39,2.136,.173,.137,bronze);
     box(x,b-.061,.474,2.843,.18,.491,cream)
   }
   balcony(m,x,8.085,.566,3.411);
   box(left,14.761,.561,.809,.289,.796,cream);
   box(left,15.038,.523,1.105,.248,.881,stone);
   box(left,16.674,.405,1.148,.328,.931,sandstone);
   if(i%2===1)arch(m,x,16.548,.42,.614,1.791,pane,stone)
 }
 for(const [y,h,b,ink] of [[.213,.502,.559,base],[4.252,.24,.99,grey],[4.598,.37,1.145,cream],
    [14.247,.193,.791,stone],[15.428,.707,.841,grey],[16.049,.389,1.083,sandstone],[16.379,.194,1.276,cream]]){
   box(0,y,.247,width+.338,h,b,ink)
 }
 railing(m,0,16.461,.473,width,iron)
}
function hands(c,w,h){
 const a=w*.455;
 c.translate(w/2,h/2);
 c.fillStyle='#1b201b';c.beginPath();c.arc(0,0,a*1.059,0,2*PI);c.fill();
 c.fillStyle='#f3daaa';c.beginPath();c.arc(0,0,a,0,2*PI);c.fill();
 c.fillStyle='#241906';c.font='bold '+a*.209+'px Georgia';
 c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<60;i++){
   if(i%5===0)c.fillText(['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'][i/5],0,-a*.778);
   else c.fillRect(-1.312,-a*.98,2.624,a*.102);
   c.rotate(PI/30)
 }
 c.save();c.rotate((6+22/60)/12*2*PI);
 c.fillRect(-3.877,-a*.615,7.754,a*.74);c.restore();
 c.save();c.rotate(22/60*2*PI);c.fillRect(-2.77,-a*.836,5.54,a*.966);c.restore()
}

function clock(T,scene,m){
 const {at,box,bar,turn}=m,x=24.614,z=-465.362;
 at(x,floor,z);
 box(0,11.365,0,8.669,22.73,8.669,stone);
 const ring=[[15.771,.679,9.483],[19.742,.45,8.933],[20.379,.831,9.324],[25.957,.292,9.542],[26.619,.414,9.911]];
 for(const [y,h,w] of ring)box(0,y,0,w,h,w,cream);
 for(let j=0;j<4;j++){
   const a=PI*.5*j;
   at(x,floor,z,a);
   box(0,23.445,3.996,8.765,5.189,.978,stone);
   for(const d of [-1,1]){
     box(3.773*d,23.27,4.51,.626,5.965,.612,sandstone);
     turn(3.659*d,26.869,3.649,[[0,.571],[.251,.45],[.38,.211],[.681,.39],[.936,.321],[1.192,.095],[1.343,.016]],sandstone,8);
     arch(m,d*2.831,17.218,4.426,.468,1.984,pane,stone)
   }
   for(const [r,d,ink] of [[2.225,4.553,cream],[2.028,4.633,bronze],[1.929,4.688,slate]])
     bar(0,23.167,4.433,0,23.167,d,r,ink,24);
   sign(T,scene,x+sin(a)*4.711,floor+23.167,z+cos(a)*4.711,3.918,3.918,a,hands,192,'Town Hall clock');
   arch(m,0,26.832,4.231,.764,1.698,bronze,stone,.338)
 }
 at(x,floor,z);
 const profile=[[26.814,4.769],[27.49,4.584],[28.76,4.264],[30.324,3.62],[31.245,2.84],[31.978,1.542],[32.174,1.036]];
 turn(0,0,0,profile,0x736457,20);
 for(let j=0;j<8;j++){
   const a=PI*j*.25;
   for(let i=1;i<profile.length;i++){
     const [b,r]=profile[i-1],[t,v]=profile[i];
     bar(r*cos(a),b,r*sin(a),v*cos(a),t,v*sin(a),.068,bronze,4)
   }
   bar(.996*cos(a),32.08,.996*sin(a),.996*cos(a),33.706,.996*sin(a),.135,stone,5)
 }
 turn(0,0,0,[[31.862,1.46],[32.334,1.263],[32.407,.772],[33.707,.796],[33.798,1.421],[34.412,.898],[34.857,.342],[35.073,.051]],slate,12);
 bar(0,34.891,0,0,39.294,0,.065,bronze,5)
}

export function* townHall(T,scene,mat){
 const m=masonry(T,scene,mat),{at,box,face}=m;
 at(front,floor,middle,-PI/2);
 box(0,7.998,-27.834,55.063,15.996,55.543,sandstone);
 for(const s of [-1,1]){
   face([-27.552,16.01,-27.736+s*28.267],[27.552,16.01,-27.736+s*28.267],[20.923,21.225,-27.739+s*22.11],[-20.923,21.225,-27.739+s*22.11],slate)
 }
 box(0,18.41,-27.839,42.152,5.594,44.244,slate);
 streetWall(m,55.063,false);yield;
 at(47.839,floor,-460.326);
 streetWall(m,55.35,true);yield;
 at(front,floor,middle,-PI/2);
 colonnade(m);
 m.finish();yield;
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const turret=masonry(T,scene,mat);
 clock(T,scene,turret);turret.finish(!compact);yield;
 sign(T,scene,front-7.255,floor+16.992,middle,12.456,.675,-PI/2,(c,w,h)=>{
   c.fillStyle='#c4af8f';c.fillRect(0,0,w,h);c.font='bold '+h*.71+'px Georgia';
   c.textAlign='center';c.fillStyle='#4b3522';c.fillText('M E L B O U R N E    T O W N    H A L L',w/2,h*.768,w*.968)
 })
}
