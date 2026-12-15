import {scenery} from './boardwalk.js';

const {PI,sin,cos,pow,abs,sign}=Math;
const tau=2*PI;
export const lounge={x:3.22,z:-2.392,r:2.012},coffee={x:3.01,z:-3.05};
export const seat=a=>({x:lounge.x-lounge.r*cos(a),z:lounge.z-lounge.r*sin(a),yaw:-PI/2-a});

// Complete seams across the back of the sofa, too. The first sight of
// these cushions is over the handrail coming up the stairs.
export function upholstery(T,root,mat){
 const positions=[],colours=[],triangles=[],tint=new T.Color();
 function grid(w,h,colour,vertex,reverse=false){
   const base=positions.length/3;
   tint.setHex(colour);
   for(let i=0;i<=w;i++)for(let j=0;j<=h;j++){
     const [x,y,z,k=1]=vertex(i/w,j/h);
     positions.push(x,y,z);
     colours.push(tint.r*k,tint.g*k,tint.b*k);
     if(i&&j){
       const a=base+i*(h+1)+j,b=a-1,c=a-h-2,d=c+1;
       if(reverse)triangles.push(c,b,a,d,c,a);else triangles.push(a,b,c,a,c,d)
     }
   }
 }
 function finish(){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   geo.setAttribute('color',new T.Float32BufferAttribute(colours,3));
   geo.setIndex(triangles);geo.computeVertexNormals();
   const mesh=new T.Mesh(geo,mat);
   mesh.userData.soft=true;root.add(mesh)
 }
 const curve=(v,e)=>sign(v)*pow(abs(v),e);
 function cushion(centre,yaw,w,h,d,lean,tint){
   grid(32,20,tint,(u,v)=>{
     const a=u*tau,b=PI*(v-.5);
     const depth=d*curve(sin(a)*cos(b),.478);
     const x=w*curve(cos(a)*cos(b),.523);
     const y=h*curve(sin(b),.473)+.009*sin(a*9)*sin(b*6);
     const edge=1.-.14*pow(abs(sin(a*3)*cos(b*4)),5);
     return [centre.x+x*cos(yaw)-depth*sin(yaw),centre.y+y,centre.z+depth*cos(yaw)+x*sin(yaw)-y*lean,edge]
   })
 }
 return {grid,finish,cushion,curve}
}

function sofa(T,root,paint){
 const {grid,finish,cushion,curve}=upholstery(T,root,paint(5));
 function section(start,end,y,r,w,h,tint,roll=0){
   const shape=(value,e=.436)=>curve(value,e);
   grid(24,36,tint,(u,v)=>{
     const a=start+(end-start)*u,b=tau*v;
     const edge=pow(abs(2*u-1),15);
     const pillow=1.-.173*edge;
     const crease=.009*sin(6.167*a+2.612*sin(b*9))*(1.-.49*edge);
     const f=shape(sin(b))*h*pillow+crease;
     const rad=r+w*pillow*shape(cos(b))+f*roll+.006*sin(17*a+b)*sin(b);
     const bias=(a-(start+end)*.5)*(.16*w*edge);
     return [lounge.x-rad*cos(a)+bias*sin(a),y+f,lounge.z-rad*sin(a)-bias*cos(a),
       (.884+.116*sin(b))*(1.-edge*.345)*(1.+.021*sin(92*a)*sin(b*5))]
   });
   for(const a of [start,end]){
     grid(3,36,tint,(u,v)=>{
       const b=tau*v,f=.838*h*u*shape(sin(b));
       const rad=r+.835*w*u*shape(cos(b))+f*roll;
       return [lounge.x-rad*cos(a),y+f,lounge.z-rad*sin(a),.648+.197*u]
     },a===end)
   }
 }
 section(.018,1.732,.107,2.009,.487,.097,0x947663);
 section(-.021,1.74,.226,2.025,.546,.137,0xe4d6bf);
 for(let i=0;i<4;i++){
   const a=-.018+i*.439;
   section(a,a+.435,.404,1.982,.479,.158,i===1?0xfff2db:0xf8edda);
   section(a,a+.43,.644,2.363,.203,.347,0xf5e5ce,.19)
 }
 const p=seat(1.393);
 cushion({...p,y:.777},-.126,.329,.322,.136,-.311,0x263341);
 const other=seat(1.194);
 cushion({...other,y:.721},.247,.241,.217,.132,-.48,0xbf6242);
 const edge=seat(.174);
 cushion({...edge,y:.77},1.446,.34,.289,.162,-.22,0xf5ddc5);
 // A woven throw slips over the arm, down the outside towards the window.
 grid(25,30,0x997555,(u,v)=>{
   const r=1.735+.55*u;
   const x=lounge.x-r;
   const y=.554-.396*Math.max(0,v-.574)/.426;
   const z=-2.832+.615*Math.min(.615,v)+.041*v*sin(u*24);
   return [x,y+.013*sin(u*42+v),z,v>.89&&v<.933?.37:.923+.072*sin(42*u+3*v)]
 });
 finish()
}

function lamp(T,root,paint){
 const chrome=scenery(T,root,paint(2));
 const baseX=.757,baseZ=-4.151;
 const {grid,finish}=upholstery(T,root,paint(2));
 chrome.oval(baseX,.058,baseZ,.211,.071,.211,0x818181);
 chrome.rod(baseX,.053,baseZ,baseX,1.321,baseZ,.034,0xc4c4c7);
 const a=.587;
 function point(t){
   return [baseX+cos(a)*.931*(1.-cos(t)),1.32+1.196*sin(t),baseZ+sin(a)*.931*(1.-cos(t))]
 }
 const end=2.439;
 for(let j=0;j<25;j++)chrome.rod(...point(end*j/25),...point(end*(j+1)/25),.026,0xb2adae);
 const [x,y,z]=point(end);
 chrome.rod(x,y,z,x,y-.139,z,.054,0xada8a4);
 grid(32,12,0xb3a998,(u,v)=>{
   const b=v*PI*.54,r=.296*sin(b);
   return [x+r*cos(tau*u),y-.338+.235*cos(b),z+r*sin(tau*u)]
 });
 finish();chrome.finish();
 const glow=scenery(T,root);
 glow.oval(x,y-.346,z,.278,.04,.278,0xffe3a1);glow.finish()
}

export function sunroom(T,root,paint){
 sofa(T,root,paint);
 lamp(T,root,paint);
 const marble=scenery(T,root,paint(6)),walnut=scenery(T,root,paint(1)),linen=scenery(T,root,paint(5));
 const bronze=scenery(T,root,paint(7));
 const {x,z}=coffee;
 linen.box(2.692,.012,-3.172,3.923,.019,2.912,0xcbac84);
 for(const s of [-1,1]){
   bronze.box(x+s*.414,.166,z,.073,.295,.594,0x8d7258);
   for(const h of [-1,1]){
     linen.box(2.692+s*1.849,.023,-3.172+.017*h,.012,.003,2.76,0x957d63);
     linen.box(2.692,.023,-3.172+s*1.396+.017*h,3.724,.003,.012,0x8b755a)
   }
 }
 const slab=upholstery(T,root,paint(6));
 slab.grid(58,14,0x242526,(u,v)=>{
   const a=tau*u,b=tau*v,r=1-.018*(1-cos(b));
   return [x+.801*cos(a)*r,.326+.035*sin(b),z+.559*sin(a)*r]
 });
 slab.grid(58,5,0x292729,(u,v)=>[x+.793*cos(tau*u)*v,.359,z+.554*sin(tau*u)*v],true);
 slab.finish();
 const c=upholstery(T,root,paint(7));
 c.grid(40,16,0xcb8552,(u,v)=>{
   const r=.176*sin(v*1.405);
   return [x+.225+r*cos(tau*u),.502-.142*cos(v*1.405),z+.16+r*sin(tau*u)]
 });
 c.finish();
 // A dog-eared layout proof and a cap on the dark stone.
 for(let j=0;j<5;j++)linen.box(x-.313,.369+j*.006,z+.049,.358,.006,.245,0xe3d5bf,0,.16+j*.039);
 marble.box(x-.347,.402,z+.036,.183,.004,.131,0x242420,0,.302);
 linen.oval(x-.094,.432,z-.292,.121,.116,.124,0x182333);
 linen.oval(x-.211,.386,z-.226,.138,.014,.087,0x152333,0,.368);
 linen.oval(x-.094,.549,z-.292,.009,.005,.009,0x181c24);
 // Cinema wall behind a low walnut sideboard.
 walnut.box(6.004,.265,-3.944,.43,.43,4.501,0x76503f);
 for(let i=0;i<73;i++)walnut.box(5.777,.26,-6.132+i*.061,.03,.421,.043,0x996645);
 marble.box(5.997,.501,-3.945,.482,.029,4.539,0x302e2b);
 for(const a of [marble,walnut,linen,bronze])a.finish()
}
