import {blocks} from './yarraBlocks.js';
import {sunlight} from './yarraLight.js';

// The colour and spacing of curtain walls are shared across setbacks.
// Keep the interval of each mullion close to one metre, even on oblique
// street fronts. Integrating the grid when distant avoids a moving moiré.
const curtain=sunlight+`
 varying vec3 p,N;
 varying vec2 tile;
 varying vec3 building;
 float rand(vec2 a){
   vec3 h=fract(a.xyx*vec3(.1031,.1153,.1099));
   h+=dot(h,h.yzx+31.32);
   return fract((h.x+h.y)*h.z);
 }
 float edge(float u,float r,float footprint){
   return mix(1.-smoothstep(r-.018,r+.018+footprint*.43,abs(fract(u+.5)-.5)),2.*r,smoothstep(.2,1.02,footprint));
 }
 void main(){
   vec3 n=normalize(N),to=p-cameraPosition,d=normalize(to);
   vec3 ray=reflect(d,n);
   float id=building.x,high=building.y;
   float style=rand(vec2(id,2.)),seed=rand(vec2(72.,id)),g=rand(vec2(94.,id));
   float visible=clears(p);
   float incidence=max(dot(normalize(west),n),0.);
   float sunny=visible*incidence;
   float edgeLight=pow(clamp(1.+dot(n,d),0.,1.),3.);
   float openSky=smoothstep(-32.,31.,p.y-cover(p).g);
   vec3 indirect=mix(vec3(.066,.078,.105),vec3(.395,.515,.672),openSky);
   vec3 light=indirect*(.7+.3*n.y)+sunny*vec3(1.672,1.056,.574);
   float tower=step(.52,style)*step(42.,high);
   float offices=step(.39,seed);
   vec2 repeats=vec2(mix(2.42,1.31,offices),3.12+.54*style);
   vec2 uv=tile/repeats;
   uv.y+=.13*seed;
   vec2 f=fwidth(uv),room=floor(uv);
   float away=smoothstep(.22,1.42,max(f.x,f.y));
   float strip=rand(vec2(id,room.y));
   float tenant=rand(room+vec2(id,.5*id));
   float lit=step(mix(mix(.913,.76,uNight),mix(.976,.86,uNight),g),tenant)*step(.216,strip);
   float mullion=edge(uv.x,.023+g*.014,f.x);
   float sill=edge(uv.y,.055+.044*step(.68,g),f.y);
   float pier=edge(uv.x,.17-.054*g,f.x);
   float lintel=edge(uv.y,.185,f.y);
   float glass=1.-max(mix(pier,mullion,tower),mix(lintel,sill,tower));
   float panel=edge(uv.x*.25,.015,f.x*.25)*step(.67,style);
   float blind=step(tenant*.84+.16,fract(uv.y))*step(.61,tenant);
   vec3 metal=mix(vec3(.128,.161,.178),vec3(.558,.519,.446),style);
   vec3 stem=mix(vec3(.223,.104,.071),vec3(.534,.462,.381),g);
   vec3 frame=mix(stem,metal,min(1.,offices*.68+tower))*light;
   frame*=mix(.71,1.,smoothstep(0.,22.,p.y));
   // A neighbouring building interrupts the sky reflected by the glass.
   // Break the reflection slightly at the gaskets of each pane.
   vec2 r=ray.xz;
   float height=.084+.19*rand(floor(.5+13.*r))+.051*sin(r.x*19.);
   vec3 sky=min(vec3(1.7,1.45,1.34),atmosphere(ray));
   float warp=(tenant-.5)*.041*(1.-away);
   float seen=smoothstep(height-.025,height+.025,ray.y+.0017*p.y+warp);
   vec3 pane=mix(vec3(.026,.048,.081),sky,seen*.73+.06);
   vec3 tint=mix(vec3(.228,.431,.546),vec3(.644,.689,.708),seed);
   pane*=tint*(.81+edgeLight*.68)*(.72+.28*openSky);
   float sun=max(dot(ray,normalize(west)),0.);
   pane+=vec3(1.37,.735,.382)*sunny*pow(sun,54.);
   pane+=vec3(.926,.743,.551)*sunny*pow(sun,728.)*(1.-away)*(.76+tenant);
   pane+=indirect*mix((blind*.23+.051*strip),.082,away);
   pane+=mix(vec3(1.33,.783,.328),vec3(.644,.853,1.05),step(.69,strip))*
     mix(lit*(.39+.59*strip)*(1.+1.55*uNight),.044*(1.+1.2*uNight),away);
   if(abs(id-815210.)<.5){
     pane*=vec3(.423,.696,.973);
     if(p.y>258.){pane*=vec3(2.17,1.22,.56);pane+=vec3(.38,.181,.049)*visible;}
     frame=light*vec3(.093,.123,.205);
     glass=1.-max(sill*.57,mullion*.43);
     if(abs(n.z)>.87&&p.y>158.&&p.x< -400.)frame=vec3(.573,.062,.033);
   }
   float crown=smoothstep(.04,.32,building.z);
   vec3 col=mix(frame,pane,glass*(1.-panel)*crown);
   col+=sunny*vec3(.163,.135,.085)*(1.-crown);
   if(n.y>.5)col=(indirect+vec3(1.34,.791,.416)*visible*.238)*(.22+.26*g);
   gl_FragColor=vec4(mist(col,to),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;
export function* skyline(T,scene,uniforms){
 const mat=new T.ShaderMaterial({
   uniforms,vertexShader:`
     attribute vec2 property;
     varying vec3 p,N;
     varying vec2 tile;
     varying vec3 building;
     void main(){
       p=position;N=normal;tile=uv;
       building=vec3(property,property.y-p.y);
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:curtain
 });
 // Split on the street grid. From the station steps most of Southbank
 // and the blocks behind the player don't enter the draw list.
 const groups=new Map();
 for(const r of blocks){
   const k=Math.floor(r[3]/1720)+32*Math.floor(r[4]/1720);
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(r)
 }
 let count=0;
 for(const group of groups.values()){
   const P=[],N=[],U=[],F=[],I=[];
   for(const row of group){
     const [id,low,high]=row;
     const a=low*.25,b=high*.25,ring=[];
     let x=0,z=0,area=0;
     for(let i=3;i<row.length;i+=2){
       x+=row[i]*.25;z+=row[i+1]*.25;ring.push(new T.Vector2(x,z))
     }
     let prev=ring.at(-1);
     for(const q of ring){area+=prev.cross(q);prev=q}
     if(area>0)ring.reverse();
     prev=ring.at(-1);
     for(const q of ring){
       const X=q.x-prev.x,Z=q.y-prev.y,w=Math.hypot(X,Z),j=P.length/3;
       P.push(prev.x,a,prev.y,q.x,a,q.y,q.x,b,q.y,prev.x,b,prev.y);
       U.push(0,a,w,a,w,b,0,b);
       for(let i=0;i<4;i++){N.push(-Z/w,0,X/w);F.push(id,b)}
       I.push(j,j+1,j+2,j,j+2,j+3);
       prev=q
     }
     const h=P.length/3;
     for(const q of ring){P.push(q.x,b,q.y);N.push(0,1,0);U.push(q.x,q.y);F.push(id,b)}
     for(const [i,j,k] of T.ShapeUtils.triangulateShape(ring,[]))I.push(h+i,h+k,h+j)
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(P,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(N,3));
   geo.setAttribute('property',new T.Float32BufferAttribute(F,2));
   geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));geo.setIndex(I);
   geo.computeBoundingSphere();scene.add(new T.Mesh(geo,mat));
   count+=group.length;
   if(count>=220){count=0;yield}
 }
}
