import {cupGrip} from './teaHands.js';
import {brassTray,beatCopper} from './teaVessels.js';
import {rafiNote} from './rafiNote.js';
import {drinkPose,pourPose,front,rim,seat,rise,swallow} from './teaMotion.js';

const {sin,cos,hypot,min,max}=Math;

function stream(T,parent,material){
 const g=new T.CylinderGeometry(1,1,1,16,28,true),points=g.attributes.position;
 const base=points.array.slice(),tint=[],kind=[];
 for(let k=0;k<points.count;k++){
   tint.push(.381,.087,.007);
   kind.push(base[k*3],.5-base[k*3+1],8)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
 g.setAttribute('finish',new T.Float32BufferAttribute(kind,3));
 const fall=new T.Mesh(g,material);parent.add(fall);
 fall.frustumCulled=false;
 return (now,{tipX,tipY,flow},bottom)=>{
   fall.visible=flow>.001;
   if(!fall.visible)return;
   for(let k=0;k<points.count;k++){
     const v=.5-base[k*3+1];
     // Begin inside the dark bore. The stream accelerates and narrows
     // on its way down. Break into beads as the kettle tips back.
     const u=.31*v+.69*v*v,shiver=sin(59*now-21*v);
     const ripple=.074*sin(39*v-87*now)+.097*shiver;
     const width=.0056-.0027*v+.005*max(0,1-v*6)+.0022*v**12;
     const r=width*Math.sqrt(flow)*max(.01,1+ripple+(1-flow)**2*1.72*shiver);
     const dx=-.009+.083*v*(1-v)+.003*v+.001*v*shiver;
     points.setXYZ(k,tipX+dx+r*base[k*3],tipY+.009-(tipY-bottom+.013)*u,
       front+r*base[k*3+2]+.0012*v*sin(48*now-15*v))
   }
   points.needsUpdate=true;g.computeVertexNormals()
 }
}

export function teaStand(T,board,returned,camera,api,{metal,contacts,water}){
 board.name='Tea table';
 const {cup,surface}=brassTray(T,board,metal);
 const shadow=rafiNote(T,board),hand=cupGrip(T,cup,metal);
 cup.name='Guest tea';
 const kettle=new T.Group(),bail=new T.Group();
 kettle.add(bail);bail.position.y=.297;bail.name='Bail';
 board.add(kettle);beatCopper(T,kettle,metal);
 const flow=stream(T,board,metal);
 const vapour=new T.Mesh(new T.PlaneGeometry(.215,.342),new T.ShaderMaterial({
   uniforms:{age:{value:0}},transparent:true,depthWrite:false,
   vertexShader:`
     varying vec2 st;
     void main(){
       st=uv;
       vec4 eye=modelViewMatrix*vec4(0.,0.,0.,1.);
       eye.xy+=position.xy;
       gl_Position=projectionMatrix*eye;
     }`,
   fragmentShader:`
     varying vec2 st;
     uniform float age;
     void main(){
       float y=st.y,x=st.x-.5,t=age*3.54;
       float drift=y*(.15*sin(t-y*7.)+.094*cos(11.*y-t*1.78));
       float a=(x-drift+.083*sin(y*8.-t))/max(.042,.14*y);
       float b=(x-drift-.109*cos(y*9.-t*.46))/max(.052,.089*y);
       float veil=(exp(-a*a)+.7*exp(-b*b))*(.59+.34*sin(t-12.*y));
       float strength=smoothstep(0.,.32,age)*(1.-smoothstep(7.,16.,age));
       gl_FragColor=vec4(.98,.909,.815,.31*veil*smoothstep(.0,.15,y)*(1.-y)*strength);
       #include <colorspace_fragment>
     }`
 }));
 cup.add(vapour);vapour.visible=false;
 const offset=new T.Vector3();
 function sound(kind,power=1){
   board.getWorldPosition(offset);
   const dx=offset.x+seat-camera.position.x,dz=offset.z+front-camera.position.z;
   const r=camera.matrixWorld.elements,range=max(1,hypot(dx,dz));
   api.foley(kind,power*min(1,5/range),.87*(r[0]*dx+r[2]*dz)/range)
 }
 let last=-1,lift=0,poured=-20,reach=0,drank=false;
 function pose(t,sip,complete,empty,now){
   if(last>0&&last<1.45&&t>=1.45)poured=now;
   vapour.visible=!api.reduced&&now-poured<16;
   if(vapour.visible)vapour.material.uniforms.age.value=now-poured;
   if(!t&&!sip&&last===0&&!lift&&drank===empty&&returned.visible===complete)return;
   returned.visible=complete;
   const pot=pourPose(t),m=drinkPose(api.reduced?0:sip,empty);
   kettle.rotation.z=pot.tilt;
   kettle.position.set(pot.x,pot.y,front);
   reach=pot.hand;
   cup.position.set(m.x,m.y,m.z);
   cup.rotation.x=m.tilt;
   const depth=.027+(.077-.064*m.drunk)*pot.filled;
   const splash=pot.flow;
   // The surface pivots against the cup, including when it tips to drink.
   surface.visible=complete&&pot.filled>.001;
   surface.rotation.set(-m.tilt+sin(17*sip)*m.up*.038,.33*pot.filled+.164*sin(4*t)*splash+.36*m.up,0);
   surface.position.y=depth;
   surface.scale.setScalar(.703+.297*(depth-.027)/.077);
   vapour.position.set(0,depth+.163,0);
   flow(now,pot,rim+.004+depth);
   water.set(now,splash,m.up,Number(complete));
   contacts.set(.162*pot.lift,m.x,m.z,max(0,m.y-rim-.004));
   shadow.value=empty&&(!sip||api.reduced)?0:(1-rise(m.up,0,.15))*(1-rise(sip,1.77,2.41));
   const fixed=api.reduced;
   hand.visible=!fixed&&m.grip>.001;
   hand.position.set(.296*(1-m.grip),.084*(1-m.grip),.278*(1-m.grip));
   if(last>0&&last<1.29&&t>=1.29)sound('mint');
   if(last>0&&last<2.89&&t>=2.89)sound('tea',.68);
   if(lift>0&&lift<swallow&&sip>=swallow&&!api.reduced)api.foley('sip');
   if(lift>0&&lift<.84&&sip>=.84&&!api.reduced)sound('tea',.27);
   if(lift>0&&lift<3.31&&sip>=3.31&&!api.reduced)sound('tea',.72);
   last=t;lift=sip;drank=empty
 }
 return {pose,sound,hand(woman){if(reach)woman.hold(bail,reach)}}
}
