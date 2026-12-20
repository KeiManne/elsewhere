// The light follows the same sprung reference frame as the visible lenses.
// Keep a short list in front of the walker. Fading slots are retained while
// the next car drives into range, so an overtake cannot switch a beam off.
const {cos,sin,min,max,abs}=Math;
const slots=4;
export function passingLight(){
 const lenses=new Float32Array(4*slots),spill=new Float32Array(4*slots);
 const live=Array(slots).fill(null);
 const selected=Array(slots).fill(null),cost=new Float32Array(slots);
 function step(dt,cars,p){
   selected.fill(null);cost.fill(21*21);
   for(const car of cars){
     const x=p.x-car.x,z=p.z-car.z;
     if(abs(x)>36||abs(z)>36)continue;
     const along=x*car.dx+z*car.dz,across=x*car.dz-z*car.dx;
     const tail=min(0,along),ahead=max(0,along-13);
     const score=across*across+tail*tail*2.25+ahead*ahead+.096*along*along-(live.includes(car)?7:0);
     if(score>=cost[slots-1])continue;
     let i=slots-1;
     while(i&&score<cost[i-1]){
       cost[i]=cost[i-1];selected[i]=selected[i-1];i--
     }
     cost[i]=score;selected[i]=car
   }
   for(let i=0;i<slots;i++){
     const j=4*i;
     if(live[i]&&!selected.includes(live[i])){
       spill[j+3]=max(0,spill[j+3]-6*dt);
       if(!spill[j+3])live[i]=null
     }
     if(!live[i]){
       for(const car of selected)if(car&&!live.includes(car)){live[i]=car;break}
     }
     const car=live[i];
     if(!car)continue;
     if(selected.includes(car))spill[j+3]=min(1,spill[j+3]+6*dt);
     lenses[j]=car.x;lenses[j+1]=car.z;lenses[j+2]=-sin(car.yaw);lenses[j+3]=-cos(car.yaw);
     spill[j]=.512+car.height+2.04*car.pitch;spill[j+1]=car.pitch;spill[j+2]=car.brake
   }
 }
 return {step,uniforms:{lenses:{value:lenses},spill:{value:spill}}}
}

// A low dipped pattern, a wider dim skirt and a red rear reflector. On
// paving the two pools have separate centres. Walls get the side lobes.
export const movingLight=`
 uniform vec4 lenses[${slots}],spill[${slots}];
 vec3 beams(vec3 p,vec3 n){
   vec3 wash=vec3(0.);
   if(p.y>3.9||distance(p,cameraPosition)>32.)return wash;
   for(int i=0;i<${slots};++i){
     vec4 lamp=lenses[i],body=spill[i];
     vec2 delta=p.xz-lamp.xy;
     float d2=dot(delta,delta);
     if(d2>441.||body.w<.001)continue;
     float along=dot(delta,lamp.zw);
     vec2 across=vec2(lamp.w,-lamp.z);
     float side=dot(delta,across);
     float y=p.y-body.x;
     float g=abs(along)-2.045;
     if(g<-.74)continue;
     float h=abs(side)-.663;
     float dy=along>0.?y:y-.24+4.*body.y;
     vec2 off=lamp.zw*sign(along)*g+across*sign(side)*h;
     float r2=.32+dot(off,off)+dy*dy;
     float face=max(0.,dot(n,vec3(-off.x,-dy,-off.y))*inversesqrt(r2));
     float gain=(.156+.844*face)*body.w*smoothstep(-.74,.22,g);
     if(along>0.){
       float beam=1.-smoothstep(.18+g*.26,.69+g*.632,h);
       float level=dy-g*body.y;
       float high=1.-smoothstep(-.007*g,.36+.052*g,level);
       float skirt=1.-smoothstep(.38*g,.48+.633*g,length(vec2(level,h*.66)));
       float strength=(beam*(.54+2.67*high)+skirt*1.66)*(1.-smoothstep(16.,21.,along));
       wash+=vec3(.858,.921,1.)*gain*strength/(1.8+.046*r2);
     }else{
       float red=(1.-smoothstep(1.,5.,sqrt(r2)))*(.39+1.86*body.z);
       wash+=vec3(1.,.036,.019)*red*gain/(1.+.47*r2);
     }
   }
   return wash;
 }
`;
