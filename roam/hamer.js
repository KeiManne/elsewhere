import {floor,quay,south,gallery} from './riverWalk.js';
import {sunlight} from './yarraLight.js';
import {masonry,lamp,glass,sign} from './civic.js';
const {PI,cos,sin}=Math;
const chalk=0xcab99d,trim=0xb8ab97,slate=0x484240,ink=0x292d30,light=lamp+0xffdfaa;
const pane=glass+0x214049;
const shows=[
 ['BLUE','HOUR','#15293b','#189aaa','#ff9575'],
 ['A QUIET','REVOLT','#521738','#e8ae52','#f45847'],
 ['REN','TRIO','#0b3453','#c09071','#a8dccb']
];
function poster(i){
 const [a,b,bg,mid,fg]=shows[i];
 return (g,w,h)=>{
   g.scale(w/300,h/420);
   g.fillStyle=bg;g.fillRect(0,0,300,420);
   g.fillStyle=mid;g.beginPath();g.arc(135,211,118,0,PI*2);g.fill();
   for(let j=1;j<15;j++){
     g.beginPath();g.strokeStyle=j%2?fg:bg;g.lineWidth=8;
     g.moveTo(-20,196+j*6);g.bezierCurveTo(68,49+6*j,147,198+j*22,326,98+15*j);g.stroke()
   }
   g.fillStyle='#fff6ea';g.font='700 56px Arial';g.fillText(a,17,56);g.fillText(b,17,109);
   g.fillStyle=bg;g.fillRect(0,362,300,58);
   g.fillStyle='#ffede2';g.font='bold 17px Arial';g.fillText('HAMER HALL',16,393);
   g.font='15px Arial';g.fillText('19:30',241,393)
 }
}

// The same three bills hang in the hall and down on the river walk.
// The display cases have real depth, even looking along the glass.
function southgate(T,scene,m,bills,sky){
 const {box,bar,turn}=m,{first,bay,pier,radius,front}=gallery;
 const gold=0xc59652,brass=0x856443,black=0x1a2022;
 const left=first+bay*2.5,right=left+11*bay,mid=(left+right)/2;
 box(mid,6.455,42.59,11*bay,.306,3.13,black);
 box(mid,6.429,41.008,11*bay,.063,.039,gold);
 box(mid,2.737,front+.026,11*bay,.363,.21,slate);
 box(mid,2.931,front,11*bay,.048,.247,brass);
 for(const x of [left,right])box(x,5.86,44.47,.206,6.6,3.84,slate);
 for(let k=3;k<=13;k++){
   const x=first+bay*k;
   box(x,7.91,42.929,bay-.037,2.721,.261,pane);
   box(x-bay*.5,5.935,front,.115,6.146,.196,black);
   box(x-bay*.5,4.628,front-.107,.036,3.354,.033,brass);
   box(x,7.838,42.566,bay,.14,.261,ink);
   box(x,9.061,41.8,2.583,.343,.107,light);
   box(x+1.352,7.862,41.07,.158,3.03,.185,slate);
   if(!(k%3)){
     turn(x,quay,pier,[[0,radius],[.118,radius],[.15,.236],[.22,.235,gold],[.25,.237,ink],[3.61,.237,trim],[3.7,radius,gold],[3.83,radius,ink]],slate,20)
   }
   // Warm timber, a reveal at the floor and a rail of spotlights.
   box(x,4.55,46.17,bay,4.14,.14,0xa46948);
   for(let j=-5;j<=5;j++)box(x+.256*j,4.59,46.064,.102,3.65,.111,j%2?0x75422b:0x653720);
   box(x,3.037,44.62,bay,.233,3.84,0x97613d);
   box(x,3.117,42.712,bay,.041,.063,light);
   box(x,6.183,42.88,bay,.078,.073,black);
   bar(x,6.187,42.88,x,5.917,43.02,.111,black,10);
   bar(x,5.926,43.014,x,5.901,43.028,.094,light,10);
   if(k%2===0){
     const bill=bills[(k/2)%3].clone();
     const back=front+.665;
     bill.rotation.set(0,PI,0);bill.scale.setScalar(.356);bill.position.set(x,4.685,back);scene.add(bill);
     box(x,4.685,back+.068,1.729,2.394,.105,black);
     box(x,4.685,back+.117,1.765,2.43,.057,gold);
     for(const s of [-1,1])bar(x+s*.62,5.831,back+.065,x+s*.62,6.37,back+.065,.011,brass,4)
   }
 }
 const glass=new T.Mesh(new T.PlaneGeometry(right-left,3.38),new T.ShaderMaterial({
   transparent:true,depthWrite:false,uniforms:sky,
   vertexShader:`varying vec3 P;
     void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
   fragmentShader:sunlight+`varying vec3 P;
     void main(){
       vec3 r=normalize(P-cameraPosition);r.z=-r.z;
       r.y+=.006*sin(2.192*P.x)*sin(1.6*P.y);
       float horizon=smoothstep(.03,.165,r.y-.052*abs(sin(r.x*26.)));
       vec3 image=mix(vec3(.039,.061,.068),min(vec3(2.),atmosphere(normalize(r))),horizon);
       gl_FragColor=vec4(image,.093+.71*pow(1.-abs(r.z),4.));
       #include <colorspace_fragment>
     }`
 }));
 glass.rotation.y=PI;glass.position.set(mid,4.62,front);scene.add(glass);
 wayfinding(T,scene,m,first+10*bay)
}

function wayfinding(T,scene,{box,bar},x){
 const z=39.85,y=5.939,w=3.18,h=.84,rail=0x161b1e;
 box(x,y,z,.21,h+.102,w+.12,rail);
 for(const v of [z-1.22,z+1.22]){
   bar(x,y+.415,v,x,6.845,v,.029,ink,8);
   bar(x,6.83,v,x,6.83,41.38,.044,ink,8)
 }
 bar(x,y+.394,z-w*.45,x,6.83,z+w*.45,.023,slate,6);
 for(const side of [-1,1])sign(T,scene,x+side*.112,y,z,w,h,side*PI/2,(g,W,H)=>{
   g.fillStyle='#17262a';g.fillRect(0,0,W,H);
   g.fillStyle='#ffcb57';g.fillRect(0,0,10,H);
   g.beginPath();g.strokeStyle='#fff6df';g.lineWidth=8;
   g.moveTo(72,H-30);g.lineTo(72,32);g.moveTo(39,65);g.lineTo(72,32);g.lineTo(105,65);g.stroke();
   g.fillStyle='#fff7df';g.font='bold 53px Arial';
   g.fillText(side<0?'Flinders St':'South Beach',146,64,352);
   g.font='40px Arial';g.fillStyle='#ffe2ac';g.fillText(side<0?'Station & trams':'River walk',146,112)
 },512)
}

export function* hamerHall(T,scene,mat,sky){
 const m=masonry(T,scene,mat),{bar,box,turn,face,at}=m;
 const x=-56.875,z=83.674;
 at(x,0,z);
 // Set the lower curtain wall back from the drum. The recess is visible
 // between the posters as you round the last bend at the bridge.
 turn(0,0,0,[[0,28.36],[14.182,28.36,pane],[14.287,31.53,slate],[16.02,31.53],[16.094,30.983,slate],[24.713,30.983],[25.592,25.762,slate],[28.63,24.98,ink],[28.63,.0,slate]],trim,96);
 for(const [r,h] of [[31.616,16.03],[31.71,22.313],[31.71,25.174],[31.71,25.591]]){
   turn(0,0,0,[[h-.176,r],[h,r]],h>25?chalk:slate,96)
 }
 const total=40,bills=[];
 for(let i=0;i<total;i++){
   const a=2*PI*i/total,depth=31.47,w=4.933;
   const dx=sin(a),dz=cos(a);at(x+depth*dx,0,z+depth*dz,a);
   box(.0,15.134,0,w,.952,.32,chalk);
   box(.0,24.652,0,w,1.626,.372,chalk);
   box(.0,25.413,.2,w,.125,.176,chalk);
   box(0,22.816,-.375,w,2.066,.36,ink);
   box(w*.455,22.806,0,.331,2.343,.371,chalk);
   for(let k=0;k<4;k++){
     const v=16.662+1.46*k;
     for(const s of [-1,1]){
       const C=(i+k)%5===0?0xc3b09a:chalk;
       if(k===1&&i%2!==0){
         box(s*1.794,v,0,1.323,1.425,.277,C);
         box(0,v,-.131,2.21,1.227,.296,pane)
       }else box(s*1.229,v,0,2.422,1.421,.274,C)
     }
   }
   box(0,14.2,0,w,.197,.582,ink);
   box(0,14.069,-1.784,w,.124,3.372,slate);
   box(-.88,14.014,-1.922,1.728,.159,.175,light);
   box(.5,12.21,-3.13,.125,4.347,.197,slate);
   box(-1.319,12.11,-3.03,.184,4.317,.249,slate);
   if(i>=12&&i<=27&&i%2===1){
     box(.0,19.451,.351,4.73,6.643,.246,slate);
     const id=i%3,X=x+(depth+.497)*dx,Z=z+(depth+.497)*dz;
     if(bills[id]){
       const repeat=bills[id].clone();
       repeat.rotation.set(0,a,0);repeat.position.set(X,19.451,Z);scene.add(repeat)
     }else bills[id]=sign(T,scene,X,19.451,Z,4.657,6.508,a,poster(id),256);
     for(const s of [-1,1])bar(1.954*s,22.721,.352,1.954*s,23.858,.186,.031,slate,5)
   }
 }
 at(0,0,0);
 // Southgate and the split-level gallery behind the steps.
 box(-84.81,8.733,81.43,29.8,13.18,60.591,0x8a785f);
 box(-99,8.701,58.738,10.974,12.672,15.172,0x555352);
 box(-113.006,2.039,51.812,34.2,1.041,25.561,0x3000000+0x8c8580);
 box(-113.751,5.708,55.702,36.296,8.641,18.952,0x352e2a);
 box(-117.65,9.899,52.839,49.616,1.289,23,0x85776d);
 box(-118.63,10.427,42.669,44.879,.427,4.123,0xc1b198);
 southgate(T,scene,m,bills,sky);
 m.finish();yield;
 // Steel mast over the copper-coloured State Theatre roof.
 const compact=scene.userData?.touchAuto||scene.userData?.lowPower;
 const mast=masonry(T,scene,mat);
 mast.at(-71.351,0,235.53);
 mast.turn(0,0,0,[[0,43.7],[17,43.7],[17.2,37.9],[25,35.6],[25.35,30.9],[28.3,30.9],[40.1,16.1],[49.1,.0]],0x917563,32);
 const ring=[[32.11,30],[40.9,20.424],[50.428,13.269],[60.336,8.424],[70.274,5.272],[82.1,3.85],[92.713,2.875],[104,2.012],[116,1.427],[129,1.149],[143.553,.849],[154,.352],[159.58,.027]];
 for(let j=0;j<10;j++){
   const a=j*PI/5,b=a+PI/5;
   for(let i=1;i<ring.length;i++){
     const [ay,r]=ring[i-1],[by,q]=ring[i];
     mast.bar(r*sin(a),ay,r*cos(a),q*sin(a),by,q*cos(a),i<5?.271:.156,0xf6ead4,5);
     if(i<=9){
       for(const [t,u] of [[a,b],[b,a]])
         mast.bar(r*sin(t),ay,r*cos(t),q*sin(u),by,q*cos(u),i<=5?.097:.075,trim,4)
     }
   }
 }
 mast.finish(!compact);yield
}

export function parasol(m,x,y,z,r,ink=0xf6601f){
 const {turn,bar}=m;
 bar(x,y,z,x,y+r*1.605,z,.038,0xa6987d,6);
 turn(x,y+r*1.413,z,[[-r*.166,r*.988],[-r*.094,r],[r*.015,r*.413],[r*.159,.051],[r*.166,0]],ink,8);
 turn(x,y+r*1.413,z,[[r*.158,0],[r*.006,r*.413],[-r*.102,r],[-r*.166,r*.988]],0xad3619,8);
 for(let i=0;i<8;i++){
   const t=PI*i/4;
   bar(x,y+r*1.534,z,x+.995*r*sin(t),y+r*1.311,z+.995*r*cos(t),.016,0x623d26,4)
 }
}
export function terrace(T,scene,mat){
 const m=masonry(T,scene,mat),{bar,turn,box,at}=m;
 const yaw=PI-Math.atan2(23,109);
 for(let i=0;i<14;i++){
   const x=-80.2+i*4.539,a=south(x)+9.47;
   at(x,quay,a,yaw);
   box(.0,2.76,0,4.638,5.388,.379,slate);
   box(0,2.22,.269,4.361,4.082,.138,pane);
   box(0,2.09,.371,.164,4.047,.186,ink);
   box(0,3.26,.39,4.394,.124,.182,ink);
   box(0,4.022,.619,2.326,.082,.239,light);
   box(0,4.951,.962,4.652,.396,2.334,slate);
   box(0,5.112,2.109,4.677,.174,.216,trim);
   if(i<12&&i>0){
     parasol(m,0,0,3.322,1.834,i%3?0xf86517:0xfa922c);
     turn(0,0,3.322,[[0,.178],[.079,.159],[.081,.069],[.736,.061],[.772,.709,trim],[.818,.711],[.818,0]],slate,10);
     for(const s of [-1,1]){
       box(1.07*s,.436,3.322,.461,.088,.453,slate);
       box(1.352*s,.666,3.322,.082,.579,.494,slate);
       box(1.07*s,.208,3.322,.059,.416,.056,ink)
     }
   }
 }
 // Rails follow the curve of the terrace. The brass cap catches the sun
 // on the return walk when the pole shadows run across the tiles.
 for(const [u,v,f,k] of [[-147,-109,quay,.34],[-109,-17,quay,.34],[-82,-15.17,floor,9.874]]){
   const len=v-u,n=Math.ceil(len/1.752);
   for(let j=0;j<=n;j++){
     const x=u+len*j/n,z=south(x)+k;
     bar(x,f,z,x,f+1.062,z,.043,ink,6);
     if(!(j%7))turn(x,f+1.039,z,[[0,.081],[.067,.061],[.156,0]],0xc9af7d,6)
   }
   for(const h of [.216,.547,.926,1.062])bar(u,f+h,south(u)+k,v,f+h,south(v)+k,h===1.062?.052:.024,h===1.062?0xad8a58:ink,6)
 }
 m.finish()
}
