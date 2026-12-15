import {ties} from './frontSteps.js';
import {reflection} from './reflections.js';

// A shallow version of the room lives behind the sliding glass on Sirocco.
// It shares the desert batches. The reader and the interactive room stay unloaded.
export function homestead(T,scene,hx,y,hz,waiting,box,light){
 const {sin,cos,PI}=Math;
 const ash=0xac6a40,reed=0x83442d,oak=0x512719,iron=0x291e20,sand=0xbc855f;
 const timber=(x,h,z,w,b,d,c=oak,angle=0,roll=0)=>box(hx+x,y+h,hz+z,w,b,d,c,angle,roll);
 const lamp=(x,h,z,w,b,d,c=0xffd797)=>light(hx+x,y+h,hz+z,w,b,d,c);

 // North window, rafters and folded louvres. The lower track ends at the steps.
 timber(0,.056,4.81,9.4,.557,5.3,0x805338);
 timber(0,.346,4.86,9.27,.051,5.15,ash);
 timber(0,1.96,7.4,9.27,3.53,.22,sand);
 for(const s of [-1,1])timber(s*4.55,1.94,4.91,.21,3.62,5.02,sand);
 timber(0,3.86,5,10.12,.33,5.84,iron);
 timber(0,4.04,5,9.89,.06,5.64,0x916848);
 timber(0,3.67,2.31,9.98,.116,.47,reed);
 timber(0,3.715,2.054,10.14,.047,.069,0xe0975e);
 for(let j=0;j<8;j++)timber(0,3.531,2.43+j*.65,9.29,.202,.103,oak);
 for(const z of [2.28,2.39])timber(0,.387,z,9.13,.028,.039,0x543022);
 for(const s of [-1,1]){
   for(const j of [1.21,2.71,4.48]){
     timber(j*s,1.971,2.353,.085,3.227,.15,iron);
     timber(j*s,1.971,2.273,.056,3.204,.038,ash)
   }
   for(let i=0;i<8;i++)timber(s*(3.757+i*.123),1.938,2.226,.053,3.22,.237,i%2?reed:oak,s*.49);
   for(let i=0;i<11;i++)timber(s*2.968,3.438-i*.099,2.282,3.164,.029,.133,ash);
   // Keep the central view to the little table clear.
   timber(s*.039,1.969,2.314,.039,3.167,.044,iron);
   for(const h of [1.127,1.706])timber(s*.154,h,2.25,.04,.05,.167,0xbb8042);
   timber(s*.154,1.42,2.16,.059,.647,.063,0xc9914b);
   timber(s*1.342,2.148,2.231,.178,.603,.218,iron);
   lamp(s*1.342,2.146,2.114,.128,.478,.061,waiting?0xffe6a3:0xf5a75c);
   for(const h of [1.885,2.405])timber(s*1.342,h,2.101,.228,.061,.197,0x70442b);
   for(const dx of [-.06,.06])timber(s*1.342+dx,2.149,2.068,.014,.507,.014,iron);
   for(let j=0;j<5;j++)timber(s*3.06,.362+j*.114,2.05,2.46,.108,.458,j%2?reed:oak);
   timber(s*3.06,.875,2.034,2.57,.073,.51,0x9c5430);
   timber(s*3.06,.916,2.047,2.448,.03,.406,0x442e1f);
   for(let j=0;j<26;j++){
     const a=j*2.4;
     timber(s*(2.026+.08*j),.964+.059*cos(a*3),2.041+.106*sin(a),.128,.331+.209*sin(j*1.713),.053,
       j%3?0x5b6c3d:0x8b8444,a,sin(2*a)*1.17)
   }
 }
 for(let j=0;j<3;j++)timber(0,.299-j*.104,2.085-j*.196,3.254,.117,.21,j%2?reed:ash);

 // The shelves leave a reading alcove under the strip light.
 for(let i=0;i<5;i++){
   const x=(i-2)*1.73;
   timber(x,1.866,7.197,1.638,2.93,.245,oak);
   for(let j=0;j<4;j++){
     const z=6.96,h=.922+j*.592;
     timber(x,h,z,1.674,.069,.35,reed);
     for(let k=0;k<9;k++){
       const a=i*3.17+k*.88+j*2.326;
       timber(x-.721+k*.175,h+.235+.034*sin(a),z,.134,.412+.068*sin(a),.237,
         [0x88422e,0xe3b96d,0x3e4239,0x9a633a,0x68312b][(i+j*2+k*3)%5])
     }
   }
   lamp(x,3.189,6.949,1.554,.037,.082,0xf3a653)
 }
 // Leather chair, the low table, the envelope and the blue computer screen.
 timber(-3.163,.76,4.404,1.48,.52,2.682,0x823622);
 timber(-3.816,1.124,4.411,.326,.823,2.629,0x5f2017);
 for(const z of [3.705,5.024])timber(-3.091,1.034,z,1.127,.18,1.261,0xb5502b);
 timber(-1.642,.586,4.471,.703,.43,1.44,oak);
 timber(-1.642,.834,4.471,.866,.085,1.545,ash);
 timber(-.793,.386,4.235,5.206,.026,2.946,0x9e3423);
 for(let i=0;i<6;i++)timber(-.793,.402,3.13+.415*i,5.106,.014,.061,0xcb8941);
 timber(3.783,1.159,4.213,1.117,.095,2.872,ash);
 for(const z of [3.127,5.34])timber(3.799,.74,z,.75,.78,.078,oak);
 timber(3.796,1.526,3.827,.893,.517,.09,iron,.787);
 lamp(3.639,1.522,3.627,.462,.44,.144,0x6896ac);
 timber(.682,.726,5.079,.551,.738,.53,reed);
 timber(.682,1.107,5.079,.922,.08,.739,ash);
 timber(.683,1.375,5.036,.65,.456,.075,oak);
 lamp(.683,1.375,4.989,.602,.39,.026,waiting?0xfff5c0:0xc39b6a);
 if(waiting)lamp(.68,1.376,4.969,.096,.096,.023,0xa63021);
 for(const x of [-2.59,3.751]){
   const h=x<0?2.181:1.688,z=x<0?5.918:5.106;
   timber(x,h*.5,z,.038,h,.036,iron);
   for(let k=0;k<11;k++){
     const a=(k-5)*.093,w=.707-.342*a*a*6;
     lamp(x,h+a*.79,z,w,.061,w,0xffdaa1);
     timber(x,h+a*.79-.031,z,w+.007,.012,w+.007,reed)
   }
 }

 // The east veranda has a clear lane between its posts and the skiff.
 timber(5.34,.173,4.981,1.416,.321,4.95,ash);
 timber(5.34,.228,2.503,1.417,.17,.343,reed);
 timber(5.34,.103,2.232,1.417,.126,.26,ash);
 timber(5.97,2.986,4.959,.16,.22,5.236,oak);
 for(let i=0;i<15;i++)timber(5.364,3.177,2.454+i*.358,1.661,.157,.078,reed);
 for(const z of [2.638,4.977,7.339]){
   timber(5.967,1.49,z,.144,2.873,.143,oak);
   timber(5.967,.423,z,.171,.244,.178,iron);
   timber(5.967,2.785,z,.187,.132,.183,ash)
 }
 for(let j=0;j<7;j++)timber(4.684,1.504,5.091+j*.15,.07,2.302,.143,j%2?reed:oak);
 for(const z of [5,6.077])timber(4.698,1.57,z,.149,2.539,.108,oak);
 timber(4.736,1.381,5.249,.174,.046,.225,0xb97c38);
 lamp(5.878,1.893,4.979,.121,.184,.16);
 timber(5.971,2.278,4.979,.16,.084,.159,0xb33720);
 const post=new T.Group();
 post.position.set(hx+5.97,y+2.278,hz+4.979);post.rotation.y=-PI/2;
 scene.add(post);
 const gust=ties(T,post,0,0,0);

 const glass=reflection(T,scene,new T.PlaneGeometry(9,3.128),'glass');
 glass.rotation.y=PI;glass.position.set(hx,y+1.95,hz+2.367);glass.visible=false;
 return (eye,dusk,time)=>{
   const r=eye.position.distanceToSquared(glass.position);
   post.visible=r<50*50;
   if(post.visible)gust(time);
   glass.visible=eye.position.z<hz+2.35&&r<54*54;
   glass.userData.opacity=(1-.71*dusk)*(1-T.MathUtils.smoothstep(r,36*36,54*54))
 }
}

// The same fixture positions light the reveals, the timber and the ground.
// No extra point lights or shadow maps are needed over the whole basin.
export function lampLight(material,x,y,z){
 material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 room;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     room=(instanceMatrix*vec4(position,1.)).xyz-vec3(${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)});
   `);
   s.fragmentShader='varying vec3 room;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     vec3 p=room;
     vec3 q=vec3(abs(p.x),p.yz);
     float farWall=smoothstep(6.4,7.,p.z);
     vec3 grainP=floor(p*vec3(45.,113.,46.))*.117;
     grainP=fract(grainP*vec3(.452,.728,.69));
     grainP+=dot(grainP,grainP.yzx+33.33);
     float fleck=fract((grainP.x+grainP.z)*grainP.y);
     float band=sin(p.y*198.+p.x*6.+sin(p.x*7.3)+p.z*3.);
     vec3 wall=vec3(1.34,2.15,2.12)-q;
     vec3 paper=vec3(-2.59,2.18,5.92)-p;
     vec3 desk=vec3(3.75,1.69,5.1)-p;
     vec3 porch=vec3(5.74,1.94,4.96)-p;
     float light=.81/(.27+dot(wall,wall));
     light+=(.21+.79*max(0.,dot(n,normalize(paper))))*2.39/(.41+dot(paper,paper));
     light+=(.25+.75*max(0.,dot(n,normalize(desk))))*1.78/(.31+dot(desk,desk));
     light+=1.14/(.166+dot(porch,porch));
     light+=farWall*max(0.,1.3-abs(3.19-p.y))*.53;
     float interior=smoothstep(2.14,2.46,p.z)*(1.-smoothstep(4.26,4.7,q.x));
     light*=min(1.,.14+interior+smoothstep(4.348,4.69,p.x)+1.-smoothstep(2.21,2.89,p.z));
     light*=1.-smoothstep(3.49,3.7,p.y);
     vec3 c=diffuseColor.rgb*vec3(1.,.604,.294);
     outgoingLight+=c*light;
     outgoingLight*=(.847+.22*fleck+.064*band)*(1.-.23*farWall);
     outgoingLight+=vec3(.031,.014,.005)*light;
     #include <opaque_fragment>
   `)
 }
}
