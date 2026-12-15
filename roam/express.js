import {lamp,masonry} from './civic.js';
import {subway} from './timesStreet.js';

const {abs,max,min,sin}=Math;
const ease=x=>(x=min(1,max(0,x)),x*x*(3-2*x));

// Start and finish each pass at rest. The join happens beyond both
// tunnel mouths, where the wall hides the ends of the carriage.
export function express(time){
 const phase=time%24;
 const run=phase<15?max(0,phase-7.23):phase-24;
 return {phase,x:.542*run*abs(run),speed:1.084*abs(run),
   doors:ease((phase-.459)/1.159)*ease((6.692-phase)/1.196)}
}

export function train(T,scene){
 const {x,z,length,depth}=subway;
 const carriage=new T.Group();
 carriage.position.set(x,-depth,z+length+4.615);
 scene.add(carriage);
 // Brushed silver flattens the reflection of the platform tubes into
 // long horizontal streaks. The lamps inside travel with the car.
 const mat=new T.ShaderMaterial({side:T.DoubleSide,
   vertexShader:`
     attribute vec4 dye;
     varying vec4 coat;
     varying vec3 n,p;
     void main(){
       coat=dye;n=normal;p=(modelMatrix*vec4(position,1.)).xyz;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     varying vec4 coat;
     varying vec3 n,p;
     void main(){
       vec3 v=normalize(cameraPosition-p);
       float tube=clamp((230.77-p.z)*1.733,0.,1.);
       vec3 metal=vec3(.593,.568,.514)*(.99+.12*sin(28.*p.y))+.31*abs(n.y);
       float shine=pow(max(0.,dot(reflect(-v,n),normalize(vec3(.02,.159,-1.)))),48.);
       vec3 sheen=coat.rgb*metal*(.54+.62*shine);
       vec3 seat=coat.rgb*vec3(1.4,1.14,.83);
       vec3 c=mix(seat,sheen,tube);
       if(coat.w>.5)c=coat.rgb*2.33;
       c*=.36+.64*(1.-smoothstep(1.,6.,abs(p.x-35.53)));
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const {box,bar,turn,finish}=masonry(T,carriage,mat);
 const silver=0xbbc0c4,rubber=0x131b21,blue=0x313e61;
 // Looking into an actual lit carriage, through the glass in the doors.
 box(0,1.182,2.761,24,2.331,.068,0xbfbbaa);
 box(0,.08,1.387,24,.083,2.916,0x37373a);
 box(0,2.326,1.38,24,.07,2.91,0xa79c88);
 for(const s of [-1,1]){
   box(0,2.236,1.396+s*.872,24,.054,.225,lamp+0xfde9c2);
   box(0,.618,1.399+s*1.09,24,.303,.53,0x40667e)
 }
 const doors=[];
 for(const s of [-1,1]){
   const part=masonry(T,carriage,mat);
   for(let j=-2;j<=2;j++){
     const a=j*4.931;
     const u=a+s*1.561;
     const q=a+s*.36;
     part.box(q,.501,-.029,.721,.753,.116,0xa8acb0);
     part.box(q,1.869,-.029,.721,.105,.114,0xa8acb0);
     for(const b of [-1,1]){
       part.box(q+b*.312,1.349,-.029,.097,1.016,.113,0xbfc5c7);
       part.box(q+b*.269,1.348,-.08,.035,1.012,.03,rubber);
       part.box(q,1.353+b*.471,-.081,.526,.042,.024,rubber)
     }
     part.box(a+s*.024,1.03,-.091,.029,1.823,.031,rubber);
     box(u,.524,0,1.678,.816,.126,silver);
     for(let k=0;k<5;k++)box(u,.238+.117*k,-.077,1.677,.043,.052,0x969b9e);
     box(u,1.402,2.69,1.413,.878,.113,0x212936);
     for(const b of [-1,1]){
       box(u+b*.739,1.398,0,.074,.966,.139,rubber);
       box(u,1.405+b*.476,0,1.541,.065,.137,rubber)
     }
     if(s>0)continue;
     box(a+2.465,1.01,0,.345,1.778,.108,silver);
     box(a,2.102,0,4.943,.451,.126,silver);
     box(a,2.163,-.067,4.942,.054,.022,blue);
     box(a,2.081,-.074,4.946,.066,.021,0xb52823);
     box(a,.07,0,4.942,.147,.119,rubber);
     box(a,.19,-.27,1.412,.042,.233,0xbb9747);
     bar(a+1.19,.118,1.483,a+1.19,2.312,1.483,.034,silver);
     box(a,.66,2.687,4.929,.717,.119,0x486178);
     box(a,1.65,2.715,.757,.44,.069,0x4c7e86);
     for(let j=0;j<4;j++)box(a+.141,1.76-.052*j,2.671,.378,.026,.014,0xdad2b6);
     // A reader bent over a paper, two seats along from the door.
     const coat=j%2?0x573c36:0x273142;
     turn(a-1.232,.71,2.17,[[0,.19],[.422,.213],[.531,.173],[.571,.092]],coat,8,1.3);
     turn(a-1.229,1.236,2.102,[[0,.076],[.087,.128],[.16,.136],[.223,.091],[.255,0]],0x986f59,8);
     turn(a-1.227,1.355,2.13,[[0,.139],[.124,.119],[.16,0]],0x191413,8);
     for(const side of [-1,1]){
       const i=a-1.226+side*.147;
       bar(i,.749,2.139,i,.671,1.67,.102,0x181d2a);
       bar(i,.671,1.67,i,.198,1.638,.078,0x181d2a);
       bar(i,1.14,2.109,i,.91,1.961,.076,coat);
       bar(i,.91,1.961,i,1.003,1.776,.061,coat);
       box(i,1.04,1.756,.295,.243,.027,0xd3cabb,side*.217)
     }
   }
   doors.push(part.finish(false))
 }
 finish(false);
 return (time,p)=>{
   const state=express(time);
   carriage.visible=p.z>subway.z-7&&abs(p.x-x)<12&&abs(state.x)<17;
   carriage.position.x=x+state.x;
   carriage.position.y=-depth+.0046*sin(time*22)*min(1,state.speed*.3);
   doors[0].position.x=-state.doors*.635;doors[1].position.x=state.doors*.635;
   return state
 }
}
