import {neon} from './timesLight.js';
import {panels} from './timesStreet.js';
import {scenery} from './boardwalk.js';
import {streetPlate} from './streetPlate.js';
import asphalt from './surfaces/pavement.jpg';
import shops from './surfaces/shopfronts.webp';

const {min,max,hypot}=Math;

const walls=neon+`
 varying vec3 p,n;
 varying vec4 b;
 varying vec2 tex;
 uniform sampler2D rooms,street;
 uniform float opened,grit;
 float edge(float u,float edgeWidth,float du){
   float a=abs(fract(u+.5)-.5);
   return mix(1.-smoothstep(edgeWidth-du*.36,edgeWidth+du*.36,a),min(1.,edgeWidth*2.),smoothstep(.34,1.,du));
 }
 vec3 retail(vec2 t,vec3 dir,vec3 normal,float trim,float k,vec3 stone,vec3 reflection){
   float s=5.2+4.37*k;
   vec2 face=vec2(t.x/s,t.y/4.4);
   float i=floor(face.x);
   vec2 f=vec2(fract(face.x),face.y);
   vec2 leather=fwidth(face);
   float mullion=edge(face.x*4.,.02,leather.x*4.);
   float lintel=edge(f.y-.714,.018,leather.y);
   float pane=1.-max(mullion,lintel);
   float col=smoothstep(.047,.08,min(f.x,1.-f.x));
   float mask=col*smoothstep(.022,.068,f.y)*(1.-smoothstep(.88,.925,f.y));
   float seed=grain(vec2(i+trim,b.x)),which=floor(12.*seed);
   vec3 T=vec3(normal.z,0.,-normal.x);
   vec3 local=vec3(dot(dir,T),dir.y,max(.0001,-dot(dir,normal)));
   vec3 ray=local/vec3(s,4.4,2.7);
   vec3 inv=sign(ray)/max(abs(ray),.00001);
   vec3 len=(step(vec3(0.),ray)-vec3(f,0.))*inv;
   float z=min(min(len.x,len.y),len.z);
   vec2 room=clamp(f+ray.xy*z,.006,.994);
   float atSide=1.-step(len.z,z+.001);
   room=mix(room,f,.414*atSide);
   vec2 pos=(vec2(mod(which,3.),3.-floor(which/3.))+.024+.952*room)/vec2(3.,4.);
   vec3 store=mix(vec3(.38,.26,.18),pow(texture2D(rooms,pos).rgb,vec3(2.2)),opened);
   vec3 label=mix(vec3(.047,.032,.031),vec3(.25,.218,.145),step(.5,seed));
   vec3 roomLight=store*mix(.844,2.43,step(.23,seed))*(1.-.27*atSide);
   // A thin enamel rim, a shadow under the lintel, and proper
   // grazing reflections on the recessed pane behind the masonry.
   float fresnel=pow(1.-clamp(local.z,0.,1.),3.);
   float reveal=smoothstep(.05,.096,min(f.x,1.-f.x))*smoothstep(.066,.124,.925-f.y);
   float edgeLight=edge(face.x*4.+.021,.006,leather.x*4.);
   roomLight*=.57+.43*reveal;
   roomLight=mix(roomLight,reflection*2.47,.14+.59*fresnel);
   vec3 frame=vec3(.042,.046,.053)+reflection*(.26+1.3*edgeLight);
   vec3 shopfront=mix(stone*mix(vec3(1.),.38+2.26*label,.63)*(.39+.61*col),mix(frame,roomLight,pane),mask);
   shopfront+=vec3(1.95,1.28,.62)*smoothstep(.44,.45,seed)*step(abs(f.y-.935),.008)*col;
   return shopfront;
 }
 void main(){
   if(n.y>.9){
     gl_FragColor=vec4(mist(p,splash(p,n)*.067),1.);
   }else{
     vec3 v=normalize(p-cameraPosition);
     vec3 r=reflect(v,n);
     float id=b.x;
     float d=distance(cameraPosition,p);
     vec3 l=splash(p,n);
     float h=b.y+b.z;
     float hero=b.w;
     float marble=step(.49,id);
     vec2 grid=vec2(mix(1.49,2.64,id),3.42+grain(vec2(id,.19))*.93);
     if(hero==1.)grid=vec2(3.414,3.34);
     if(hero==2.)grid=vec2(1.338,3.83);
     if(hero==3.)grid=vec2(2.4,4.09);
     vec2 cell=vec2(tex.x/grid.x,(p.y-5.42)/grid.y),halfCell=fwidth(cell);
     vec2 ix=floor(cell);
     float horizontal=edge(cell.y,.092+.074*marble,halfCell.y);
     float mullion=edge(cell.x,.038+.113*marble,halfCell.x);
     float arch=edge(cell.x*.25,.018*marble,halfCell.x*.25);
     vec3 beam=mix(vec3(.045,.052,.067),vec3(.34,.283,.229),marble)*mix(.77,1.29,id);
     if(hero==1.)beam=vec3(.486,.399,.333);
     if(hero==2.)beam=vec3(.057,.092,.128);
     if(hero==3.)beam=vec3(.336,.257,.19);
     float sh=grain(vec2(ix.y+3.6,id+.4));
     float room=grain(ix+vec2(id,142.33*id));
     float lit=smoothstep(.674,.946,mix(room,sh,.348));
     float blind=edge(cell.x*3.,.024,halfCell.x*3.);
     float row=fract(cell.y);
     vec2 win=fract(cell);
     vec3 lamp=mix(vec3(1.,.587,.268),vec3(.673,.869,1.),grain(vec2(id*171.,ix.y)));
     float floorLamp=smoothstep(.74,.935,room)*step(.58,row)*step(win.x,.887)*step(.18,win.x);
     float twinkle=mix(1.,.74+.26*sin(32.*row),1.-smoothstep(.042,.14,halfCell.y));
     float windows=lit*twinkle*(.341+floorLamp+.25*row);
     vec3 curtain=vec3(.029,.048,.062)*l+lamp*windows*(hero==1.?.37:.87);
     float rib=sin(6.2832*cell.x);
     vec3 mirror=splash(p+vec3(r.x,0.,r.z)*18.,r)*vec3(.084,.127,.151);
     mirror*=mix(.68,1.1,grain(floor(cell*vec2(.5,.25))+id));
     curtain+=mirror*(.45+pow(1.-abs(dot(n,v)),2.)*1.9);
     vec3 wall=beam*(l+.027)*(.87+.136*rib);
     wall+=vec3(.154,.151,.149)*edge(cell.y+.133,.011,halfCell.y)*l;
     vec3 stone=wall;
     if(p.y<19.&&d<96.){
       vec2 uv=vec2(tex.x,p.y);
       vec3 grainMap=texture2D(street,uv*.365).rgb;
       vec2 slope=(grainMap.gb-.5)*.61;
       vec3 normal=normalize(n+vec3(n.z*slope.x,slope.y,-n.x*slope.x));
       vec2 course=uv/vec2(1.858,.751);
       course.x+=floor(course.y)*.5;
       vec2 width=fwidth(uv)/vec2(1.858,.751);
       float seam=max(edge(course.x,.0029,width.x),edge(course.y,.008,width.y));
       float fleck=grain(floor(course)+b.x);
       float shadow=smoothstep(.01,.34,p.y);
       vec3 blocks=(beam+.104)*(.76+.51*fleck)*(.36+1.29*grainMap.r);
       blocks*=1.-.53*seam;
       blocks*=splash(p,normal)*(.42+.58*shadow);
       vec3 glint=splash(p+vec3(r.x,0.,r.z)*13.,reflect(v,normal));
       blocks+=.115*glint*(1.-seam)*pow(1.-clamp(-dot(normal,v),0.,1.),2.);
       stone=mix(wall,blocks,grit*(1.-smoothstep(46.,96.,d)));
       wall=mix(wall,stone,(1.-smoothstep(11.,19.,p.y))*(.26+.6*marble));
     }
     float structure=max(mullion,max(horizontal,arch));
     vec3 c=mix(curtain,wall,clamp(max(.77*blind,structure),0.,1.));
     if(hero==1.){
       float rail=edge(cell.y-.31,.038,halfCell.y);
       c=mix(c,vec3(.34,.313,.286)*l,.66*rail);
       c+=beam*l*.36*edge(cell.x*.5,.019,halfCell.x*.5);
     }
     if(p.y<5.48){
       c=wall;
       if(p.y>.3&&p.y<4.76&&d<195.)c=retail(vec2(tex.x,p.y-.32),v,n,b.y,id,stone,mirror);
       if(p.y>4.67&&p.y<5.27)c*=.17;
     }
     if(p.y>h-.37&&hero>0.)c+=vec3(.093,.082,.069);
     gl_FragColor=vec4(mist(p,c),1.);
   }
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`;

export function* theatreDistrict(T,scene,street,light){
 const mass=panels(T),detail=scenery(T,scene,light.paint),top=scenery(T,scene,light.bright);
 // One packed albedo and slope map serves the plaza and the stone bases.
 const grit=light.shared.grit={value:0};
 const tile=streetPlate(T,asphalt,undefined,()=>grit.value=1);
 tile.wrapS=tile.wrapT=T.RepeatWrapping;tile.anisotropy=4;
 light.shared.street={value:tile};
 const open={value:0},windows=streetPlate(T,shops,undefined,()=>open.value=1);
 let i=0;
 for(const {x0,x1,z0,z1,points:v,h,bin:id} of street.towers){
   if(++i%180===0)yield;
   const seed=(id*.381966)%1,x=(x0+x1)*.5,z=(z0+z1)*.5;
   const hotel=id===1024727,glass=[1024714,1076844,1085682,1085493].includes(id);
   const hero=hotel?1:glass?2:id===1022581||id===1024757?3:0;
   const near=x1> -142&&x0<115&&z1> -240&&z0<312;
   let ring=v,base=0;
   function shell(y){
     if(y<=base)return;
     const texture=[glass?.32:hero?.814:seed,base,y-base,hero];
     mass.rim(ring,base||-1,y,texture);mass.cap(ring,y,texture);
     base=y
   }
   function inset(a,b,dx=0,dz=0){
     ring=ring.map(([u,q])=>[x+(u-x)*a+dx,z+(q-z)*b+dz])
   }
   if(hotel){
     shell(32.81);
     ring=[[-119,-59],[-47,-59],[-47,-9],[-119,-9]];shell(39.59);
     ring=[[-117,-60],[-43.61,-60],[-43.61,-8.13],[-117,-8.13]];shell(h-15);
     inset(.92,.82);shell(h-7);inset(.8,.86)
   }else if(h>70&&id!==1022581){
     const base=glass?41.39:id===1024757?47.32:27.7+27*seed;
     shell(min(h*.67,base));inset(.773+seed*.173,.712+seed*.25);
     if(h>119&&seed>.32){shell(.77*h);inset(.85,.925)}
     shell(h-max(4,h*.075));inset(.73,.81)
   }
   shell(h);
   if(id===1022624){
     // The former theatre block has a low podium and upper steelwork.
     inset(.76,.86);shell(31.957)
   }
   if(!near)continue;
   const {box,tube}=detail;
   if(h>46){
     const u=max(3,min(19,(x1-x0)*.215)),w=max(3,min(17,(z1-z0)*.25));
     box(x,h+1.6,z,u,4.1,w,0x303139);
     for(let j=0;j<3;j++){
       const y=h+8+((id%23+7*j)%22),a=x+u*(j-1)*.243;
       tube(a,h+2,z,a,y,z,j?.47:.89,0x343039);
       top.dot(a,y,z,.238,j?0xff3822:0xff4735)
     }
   }
   if(x1< -76||x0>83)continue;
   for(let j=0;j<v.length;j++){
     const [a,b]=v[j],[e,f]=v[(j+1)%v.length];
     const w=hypot(e-a,f-b);if(w<4.31)continue;
     const nx=(f-b)/w,nz=(a-e)/w,yaw=Math.atan2(nx,nz);
     for(const y of [.22,4.637,5.31])box((a+e)*.5,y,(b+f)*.5,w,y<1?.4:.148,y<1?.31:.573,y<1?0x3d3934:0x27272b,0,yaw);
     const count=Math.max(1,Math.round(w/7.24));
     for(let n=0;n<count;n++){
       const p=a+(e-a)*n/count,q=b+(f-b)*n/count;
       box(p,2.42,q,.348,4.714,.354,0x48454b,0,yaw)
     }
   }
 }
 mass.draw(scene,new T.ShaderMaterial({uniforms:{...light.shared,rooms:{value:windows},opened:open},
   vertexShader:`
   attribute vec4 tag;varying vec3 p,n;varying vec4 b;varying vec2 tex;
   void main(){p=position;n=normal;b=tag;tex=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:walls}));
 detail.finish();top.finish()
}
