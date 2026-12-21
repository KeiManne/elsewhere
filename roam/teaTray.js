// The tray is turned a quarter turn into the room. Use the table's own
// coordinates for the two journals, the lip of the spout and the saucer.
const {sin,cos,min,max,sqrt}=Math;
export const tip=.72,pivotX=13.92,pivotY=7.26,cupY=7.107;
const lipX=-.387,lipY=.288;
const outletX=pivotX+(.265+lipX)*cos(tip)-(-.078+lipY)*sin(tip);
const outletY=pivotY+(.265+lipX)*sin(tip)+(-.078+lipY)*cos(tip);
// The leading edge takes longer to reach the empty cup than the last
// drop takes to hit the surface. Keep both ends free of the brass nozzle.
const drop=t=>t*(.24+4.905*t),flight=h=>(sqrt(.24**2+19.62*h)-.24)/9.81;
const start=.253,stop=.981,first=start+flight(outletY-cupY-.05),last=stop+flight(outletY-cupY-.127);
export function teaFlow(age,box){
 const fill=min(1,max(0,(age-first)/(last-first)));
 if(age<start||age>=last)return fill;
 const surface=cupY+.05+.077*fill;
 const top=outletY-drop(max(0,age-stop)),base=max(surface,outletY-drop(age-start));
 if(top>base){
   const width=.025+.003*sin(age*27);
   box(outletX,(base+top)*.5,-11.51,width,top-base,width,0xe29233);
   box(outletX-width*.42,(base+top)*.5,-11.497,.007,top-base,.006,0xffdb68)
 }
 if(fill>0){
   for(let i=0;i<4;i++){
     const u=((age-first)*6.6+i*.25)%1;
     const x=outletX+sin(i*2)*(.021+.042*u),z=-11.51+cos(i*2)*(.021+.042*u);
     box(x,surface+.102*u*(1-u),z,.012,.015,.012,i%2?0xffc361:0xffe599)
   }
 }
 return fill
}

// The same stepped cherry blossom appears on the letter, kettle and cup.
export function plum(box,x,y,z,unit,c,heart){
 for(const s of [-1,1]){
   box(x+s*unit*1.54,y,z,unit*1.91,unit*1.91,unit*.48,c);
   box(x,y+s*unit*1.54,z,unit*1.91,unit*1.91,unit*.48,c)
 }
 box(x,y,z,unit*1.29,unit*1.29,unit*.66,heart)
}

// Enamel catches the paper lantern at the head of the table. A player
// can mine it away and put it back, just like the blocks under the tray.
export function celadon(T){
 const enamel=new T.MeshLambertMaterial();
 const lamp={value:0};
 enamel.onBeforeCompile=s=>{
   s.uniforms.paperLamp=lamp;
   const varying='varying vec3 localPoint,boxSize;\n';
   s.vertexShader=varying+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     localPoint=position;
     boxSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   `);
   s.fragmentShader=varying+'uniform float paperLamp;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 p=(vec4(-vViewPosition,1.)*viewMatrix).xyz+cameraPosition;
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     vec3 ray=reflect(normalize(p-cameraPosition),n);
     vec3 ledges=(.5-abs(localPoint))*boxSize;
     // One axis is zero on every face. The next-smallest is the edge.
     float d=max(min(ledges.x,ledges.y),min(ledges.z,max(ledges.x,ledges.y)));
     float pixel=max(fwidth(d),.0006);
     float lip=(1.-smoothstep(.0008,.0024+pixel,d))*min(1.,.004/pixel);
     vec3 toward=vec3(15.5,7.5,-11.5)-p;
     vec2 hit=ray.yz*toward.x/max(.1,ray.x)-toward.yz;
     float reflected=step(.1,ray.x)*(1.-smoothstep(.43,.58,max(abs(hit.x),abs(hit.y))));
     float warm=paperLamp*(reflected*.34+.044*max(dot(n,normalize(toward)),0.));
     float sky=pow(max(0.,ray.y),3.);
     outgoingLight+=warm*vec3(1.,.61,.23)+sky*vec3(.049,.097,.138);
     outgoingLight+=lip*vec3(.224,.188,.124)*(.27+.73*max(0.,n.y-n.x));
     #include <opaque_fragment>
   `)
 };
 return {enamel,lamp}
}
