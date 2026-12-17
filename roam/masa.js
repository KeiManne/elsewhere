import {counterMesh} from './counterMesh.js';
export const food={corn:1,pork:2,mushroom:3,lime:4,rind:5,herb:6,onion:7,pineapple:8,salsa:9,clay:10,metal:11,skin:12,coaster:13,cloth:14,paper:15,sleeve:16,roja:17,verde:18,record:19};


const {PI,sin,cos,abs,sqrt,pow,min,max}=Math,tau=2*PI;
function hash(i){
 let h=Math.imul(i+1881,0x41c64e6d);
 h=Math.imul(h^(h>>>16),0x45d9f3b);
 return ((h^(h>>>16))>>>0)/4294967296
}
const pale=0xffffff;

// Small portions at neighbouring seats share the player's tortilla and
// filling textures. Put everything into the existing static counter draw.
export function plates(m,seats,tables){
 function portion(x,y,z,seed,scale){
   const angle=seed*2.37,a=cos(angle),b=sin(angle),kind=seed%3?food.pork:food.mushroom;
   function at(dx,h,dz,c,t,k,u,v){
     m.vertex(x+scale*(dx*a-dz*b),y+h*scale,z+scale*(dz*a+dx*b),c,t,k,u,v)
   }
   m.grid(24,4,(u,r,i,j)=>{
     const q=sin(u*tau)*r,f=cos(u*tau)*r;
     const h=.001+.011*f*f+.002*r*r*sin(u*tau*5+seed);
     at(.089*q,h,.08*f,pale,.354+.66*r,food.corn,.5+.48*q,.5+.48*f)
   },true);
   for(let i=0;i<21;i++){
     const k=seed*211+i*7,h=hash(k),l=hash(k+1);
     const x=.11*(h-.5),z=.058*(l-.5),r=.012+.008*hash(k+2);
     m.grid(6,3,(u,v,j,t)=>{
       const rr=r*[.54,1,.94,.01][t]*(.77+.42*hash(k+j));
       const dx=rr*cos(u*tau),dz=rr*sin(u*tau);
       at(x+dx,.002+v*(.022+.016*hash(k+3))+.002*sin(u*tau),z+dz,
         pale,(.42+.61*v)*(.81+.5*l),kind,.16+.68*h+dx*7,.16+.68*l+dz*7)
     },true);
     const leaf=i%3!==1;
     m.grid(4,1,(u,v)=>{
       const dx=r*v*cos(u*tau),dz=r*v*sin(u*tau);
       at(x+.55*dx,.024+.016*hash(k+3)-v*.004,z+.39*dz,leaf?0x669024:0xffefd0,.66+.55*h,leaf?food.herb:food.onion,u,v)
     },true)
   }
 }
 seats.forEach((x,i)=>{if(i!==3)portion(x,1.084,-5.055,i,1)});
 tables.forEach((z,i)=>{
   for(const s of [-1,1])portion(4.196,.679,z+s*.112,10+i*2+s,.87)
 })
}

// A thin, blistered disc with a rolled edge. Fold across its width on
// the arc of a cylinder without stretching the grain or the scorch marks.
export function tortilla(T,parent,mat){
 const m=counterMesh(T,parent,mat),bent=[];
 const rings=33,sides=119;
 m.grid(sides,2*rings+1,(u,v,i,j)=>{
   const a=u*tau,lower=j>rings;
   const r=(lower?2*rings+1-j:j)/rings;
   const edge=1+.017*sin(7*a)+.012*cos(11*a)+.013*sin(19*a+3)+.007*sin(31*a)+.004*hash(i);
   const x=r*edge*sin(a),z=r*edge*cos(a);
   const spot=.5+.5*sin(38*z+6*cos(13*x))*sin(39*x-5*cos(23*z));
   const y=.001+.0024*z*z+.0017*r*r+.004*z*z*sin(6*a+2)+.0013*cos(22*x-7*z)
    +.00088*sin(36*z+15*x)+.0014*spot*spot+.00072*hash(i+j*sides);
   const h=y+(lower?-.00185:0);
   const f=.91+.076*spot;
   const shade=1-.321*Math.exp(-4.55*z*z-1.36*x*x);
   const light=(lower?.53:f)*(.152+.848*shade);
   const px=x*.094,pz=z*.087;
   m.vertex(px,h,pz,pale,light,food.corn,.5+x*.466,.5+z*.466);
   const bend=pz*19.37;
   bent.push(px,h+.05163*(1-cos(bend)),.05163*sin(bend))
 },true);
 const mesh=m.build(),g=mesh.geometry,attr=g.attributes.position;
 const flat=attr.array.slice();
 let previous=0;
 return t=>{
   if(t===previous)return;
   previous=t;
   for(let i=0;i<flat.length;i++)attr.array[i]=flat[i]+(bent[i]-flat[i])*t;
   attr.needsUpdate=true;g.computeVertexNormals()
 }
}

// The spread is the same on both visits. Coordinates of the charred ends
// are also used to rest the onion, pineapple and herbs on top of the meat.
export function filling(T,parent,mat,pork){
 const m=counterMesh(T,parent,mat);
 const side=96,surface=new Float32Array(side*side);
 const cell=v=>max(0,min(side-1,Math.round(v*571+48)));
 function bed(x,y,z){
   const i=cell(x),j=cell(z);
   for(let a=max(0,i-1);a<=min(side-1,i+1);a++)for(let b=max(0,j-1);b<=min(side-1,j+1);b++){
     const p=b*side+a;
     surface[p]=max(surface[p],y)
   }
 }
 function height(x,z){return surface[cell(z)*side+cell(x)]}
 const r=i=>hash(i+(pork?703:6961));
 for(let i=0;i<(pork?138:62);i++){
   const x0=.124*(r(i)-.5),z0=(r(i+125)-.5)*(.066-.221*abs(x0));
   const phase=r(301+i)*tau,yaw=(r(741+i)-.5)*(pork?3.6:4.3);
   const w=(pork?.0067:.0101)+r(i+465)*.0098,d=(pork?.0046:.0074)+r(1301+i)*.0048;
   const light=.71+.79*r(955+i),amount=.156+.247*r(i+623);
   const level=i/(pork?138:62);
   const y0=.0042+level*(.008+.022*max(0,1-abs(z0)*27)*(1-abs(x0)*7))+.005*r(i+666);
   const h=pork?.0043:.0064;
   const sx=.071+.44*r(i+91),sz=.04+.59*r(i+188);
   // Irregular curled ribbons cut across the roast, with seared ends.
   // The mushrooms are wider, with the underside fanning around the stem.
   m.grid(pork?8:12,8,(u,v,k,j)=>{
     const theta=tau*u,along=2*v-1;
     const lip=sin(theta),above=cos(theta);
     const edge=pow(max(0,sin(v*PI)),pork?.278:.58);
     const tear=1+.19*sin(9*along+phase)+.11*sin(2*theta-4*along);
     const jag=pork?1+.145*(hash(88*i+k+j*6)-.5):1;
     const a=w*along+.0017*sin(theta+phase);
     const b=d*lip*edge*tear*jag+(pork?.0028*sin(along*3+phase):.0059*(1-along*along));
     const x=x0+a*cos(yaw)-b*sin(yaw),z=z0+a*sin(yaw)+b*cos(yaw);
     const y=y0+above*h*edge*tear+.0027*sin(4*along+phase)+.0031*along*cos(phase)+.0025*lip*sin(phase);
     const cooked=pork||above>.22;
     const tint=cooked?pale:0xd29056;
     const shade=(.529+.471*edge)*(.74+.26*above)*light*(.58+.42*level);
     m.vertex(x,max(.0031,y),z,tint,shade,cooked?(pork?food.pork:food.mushroom):0,sx+v*amount,sz+.14*lip+.14);
     bed(x,y,z)
   },true)
 }
 // Char and pale ribs seen along the cut faces.
 function chip(x,z,n,fruit){
   const w=(fruit?.0061:.002)+r(n)*.0033;
   const depth=fruit?.0055:.0024,h=fruit?.0054:.00185;
   const y0=max(height(x,z)-.0023,.0042)+h;
   const a=r(n+241)*tau,c=cos(a),s=sin(a),slope=.62*(r(n+46)-.5);
   m.grid(8,4,(u,v,k,j)=>{
     const sx=sin(tau*u),sz=cos(tau*u);
     const size=[.06,.96,1,.93,.009][j];
     const dx=w*size*Math.sign(sx)*pow(abs(sx),.45);
     const dz=depth*size*Math.sign(sz)*pow(abs(sz),.45);
     const px=x+c*dx+s*dz,pz=z-s*dx+c*dz,py=y0+h*(v*2-1)+dx*slope;
     const black=fruit&&j>=3&&sin(5*u+n*46)> .836;
     const tint=fruit?(black?0x823114:0xffb73a):n%3?0xf2f5d9:0xe2d5ae;
     m.vertex(px,py,pz,tint,.46+.61*v,fruit?food.pineapple:food.onion);
     bed(px,py,pz)
   },true)
 }
 if(pork){
   for(let i=0;i<10;i++)chip((r(i+187)-.5)*.119,.034*(r(i+817)-.5),1412+i,true)
 }else{
   for(let i=0;i<17;i++){
     const x0=(r(i+716)-.5)*.091,z0=(r(i+81)-.5)*.038;
     const y0=height(x0,z0),yaw=1.92*(r(i+111)-.5);
     m.grid(6,12,(u,v)=>{
       const dx=(v-.5)*.048,dz=.016*sin(PI*v)+.0022*sin(tau*u);
       const x=x0+dx*cos(yaw)-dz*sin(yaw),z=z0+dx*sin(yaw)+dz*cos(yaw);
       const y=max(.006,y0+.0046*sin(PI*v)-.006*abs(v-.5)+.0022*cos(tau*u));
       m.vertex(x,y,z,i%4?0xf2d395:0xc06622,.61+.32*cos(tau*u),food.onion);
       bed(x,y,z)
     },true)
   }
 }
 for(let i=0;i<(pork?58:23);i++){
   const x=(r(i+1017)-.5)*.124,z=(r(i+1188)-.5)*.039;
   if(height(x,z)>.006)chip(x,z,2205+i,false)
 }
 // Each torn leaf has a midrib, a curl across the vein and scalloped edges.
 for(let i=0;i<(pork?69:52);i++){
   const x0=.122*(r(228+i)-.5),z0=.048*(r(815+i)-.5),y0=height(x0,z0)+.0011;
   if(y0<.008)continue;
   const angle=r(i+921)*tau,w=.00186+.0041*r(i+512);
   const tint=[0x357112,0x649422,0x246509,0x2e7b1e,0x376909][i%5];
   m.grid(4,10,(u,v)=>{
     const a=w*(v-.5)*2.36;
     const b=w*(2*u-1)*(.173+.752*sin(v*2.9))*(.832+.21*cos(19*v+i)+.114*cos(43*v+u));
     const x=x0+a*cos(angle)-b*sin(angle),z=z0+a*sin(angle)+b*cos(angle);
     const y=y0+.0012*cos(v*5+i)+.0013*sin(v*PI)-.376*abs(b)+.35*a*cos(i*4.2)+.29*b*sin(angle);
     m.vertex(x,y,z,tint,1+.27*cos(i)-.26*abs(u-.5),food.herb,u,v)
   })
 }
 return {mesh:m.build(),height}
}

// The squeezed half and the stock in the tray use the same cut.
export function lime(m,sides=62){
 const rings=sides>24?17:6;
 m.grid(sides,rings,(u,v,i,j)=>{
   const angle=u*tau,a=(1-v)*1.54;
   const r=.0245*cos(a)*(1+.02*cos(3*angle)-.013*cos(5*angle));
   const x=sin(angle),z=cos(angle);
   m.vertex(r*x,.0213-.021*sin(a),1.076*r*z,j===rings?0xadb43b:0x518113,.53+.41*v+.19*hash(i+j*17),food.rind)
 },true);
 m.grid(sides,rings-1,(u,v)=>{
   const a=u*tau;
   const r=(1-v)*.0245*(1+.02*cos(3*a)-.013*cos(5*a));
   const f=.488*(1-v),x=sin(a),z=cos(a);
   m.vertex(r*x,.0214+.00055*v+.00016*sin(9*a),r*z*1.076,pale,.87,food.lime,.5+f*x,.5-f*z)
 },true)
}

export function halfLime(T,parent,mat){
 const m=counterMesh(T,parent,mat);
 lime(m);
 return m.build()
}
