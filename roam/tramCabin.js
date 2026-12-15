import {masonry,lamp} from './civic.js';
import {sunlight} from './yarraLight.js';

const cream=0xf2d699,oak=0xb1784c,teak=0x754328,walnut=0x512c20;
const brass=0xe1af61,dark=0x261f18,stitch=0xb79769,vinyl=0x2a5947;

// The sun can clear the roof of a building and then run down the aisle.
// Only the sky is reflected here. The city behind the panes is real geometry.
export function tramGlass(T,shared){
 return new T.ShaderMaterial({
   uniforms:shared,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   vertexShader:`
     varying vec3 p,N;
     void main(){
       p=(modelMatrix*vec4(position,1.)).xyz;
       N=mat3(modelMatrix)*normal;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:sunlight+`
     varying vec3 p,N;
     void main(){
       vec3 d=normalize(p-cameraPosition),n=normalize(N);
       float edge=1.-abs(dot(n,d));
       vec3 r=reflect(d,n);
       float glint=pow(max(dot(r,normalize(west)),0.),196.)*clears(p);
       vec3 sky=min(vec3(2.),atmosphere(r));
       gl_FragColor=vec4(.022+sky*.38+vec3(2.5,1.7,.82)*glint,.117+.51*edge*edge+.28*glint);
       #include <colorspace_fragment>
     }`})
}

// The centre floor is two steps below the saloons over the bogies.
export function saloon(T,parent,mat,glass){
 const m=masonry(T,parent,mat),{box,bar,at}=m;
 const panes=masonry(T,parent,glass);
 const straps=masonry(T,parent,mat),cord=masonry(T,parent,mat);
 box(0,.691,0,2.371,.157,4.175,walnut);
 box(0,2.979,0,2.374,.072,12.627,cream);
 for(let i=-7;i<=7;i++)box(i*.148,.776,0,.134,.018,4.029,i%3?teak:oak);
 for(const s of [-1,1]){
   const t=s<0?Math.PI:0;
   at(0,0,0,t);
   box(0,.854,4.214,2.344,.422,4.214,teak);
   for(let i=-7;i<=7;i++)box(i*.146,1.078,4.237,.136,.021,4.166,i%2?walnut:teak);
   box(0,.853,1.976,2.307,.146,.27,oak);
   box(0,.929,1.868,2.311,.026,.061,brass);
   box(0,1.084,2.14,2.311,.041,.07,brass);
   box(0,1.984,6.306,2.311,1.933,.096,oak);
   box(0,2.197,6.246,.632,.796,.064,dark);
   for(const x of [-.84,.84]){
     box(x,1.451,4.263,.576,.164,3.611,vinyl);
     box(x,1.49,4.263,.583,.025,3.607,stitch);
     box(x,1.317,4.263,.506,.267,3.57,teak);
     box(x*1.319,1.746,4.27,.115,.527,3.686,vinyl);
     box(x*1.31,2.026,4.27,.145,.062,3.716,oak);
     for(let j=0;j<6;j++)box(x,1.534,2.729+j*.566,.558,.009,.012,walnut);
     bar(x*.685,1.08,2.305,x*.685,2.913,2.305,.024,brass,8);
     bar(x*.685,1.631,2.305,x*1.309,1.631,2.305,.029,brass,8)
   }
   for(let j=0;j<6;j++){
     box(0,2.903,.526+j*1.045,2.358,.087,.067,teak);
     if(j%2===0){
       box(0,2.833,.522+j*1.045,.431,.083,.27,brass);
       box(0,2.799,.522+j*1.045,.37,.113,.222,lamp+0xffe9c3)
     }
   }
   for(let j=0;j<4;j++)panes.face([1.194*s,1.78,(2.122+1.041*j)*s],[1.194*s,1.78,(3.118+1.041*j)*s],
     [1.194*s,2.723,(3.118+1.041*j)*s],[1.194*s,2.723,(2.122+1.041*j)*s],0);
   box(1.127,1.802,4.207,.167,.081,4.273,oak);
   // Edge of the dropped platform and the step well.
   box(-1.155,.681,0,.306,.155,4.127,dark);
   box(-1.209,.631,0,.259,.069,4.104,oak);
   box(-1.303,.672,0,.088,.03,4.108,brass);
   bar(.513,2.801,-5.99,.513,2.801,5.99,.021,brass,8);
   // The offside cord has a grip level with the drop-centre doorway.
   // Keep the outer end fixed to the roof as the grip travels.
   if(s>0){
     for(const sign of [-1,1])cord.bar(.837,0,.251,.837,.055,sign*1.921,.012,0xae482a);
     cord.bar(.837,-.106,.251,.837,.025,.251,.027,brass,8);
     cord.bar(.837,-.108,.179,.837,-.108,.325,.033,0xb83313,8);
     for(const sign of [-1,1])bar(.837,2.674,1.921*sign,.837,2.674,6.071*sign,.012,0xae482a)
   }else bar(.837,2.619,-6.071,.837,2.619,6.071,.012,0xae482a);
   for(const z of [-1.922,1.922]){
     bar(.947,.737,z,.947,2.9,z,.026,brass,8);
     bar(.947,1.131,z,1.24,1.131,z,.031,brass,8);
     bar(.947,2.637,z,.517,2.803,z,.027,brass,8)
   }
   for(let j=-3;j<=3;j++){
     const z=.141+j*.53;
     for(const v of [-1,1])straps.bar(.513*s,0,z,.513*s,-.295,z+.072*v,.011,teak,4);
     straps.bar(.513*s,-.296,z-.079,.513*s,-.296,z+.079,.021,cream,6)
   }
   box(.94,1.738,1.917,.127,.169,.074,brass);
   box(.902,1.738,1.911,.088,.092,.083,0xbc3517)
 }
 m.finish(false);panes.finish(false);
 const loop=straps.finish(false),pull=cord.finish(false);
 loop.position.y=2.796;
 let last=0,pitch=0,swing=0;
 return (car,dt)=>{
   const acceleration=dt?(car.speed-last)/dt:0;last=car.speed;
   // A damped pendulum under the tram's longitudinal acceleration.
   swing+=dt*(Math.max(-3,Math.min(3,acceleration))/.295-33.25*pitch-2.49*swing);
   pitch+=dt*swing;loop.rotation.x=-pitch;
   car.pull=Math.max(0,(car.pull||0)-dt);
   const tension=Math.sin(Math.PI*Math.min(1,car.pull/.421))**2;
   pull.scale.y=1+tension*2.375;
   pull.position.y=2.674-.055*pull.scale.y
 }
}
