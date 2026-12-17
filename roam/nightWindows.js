import {scenery} from './boardwalk.js';
import {streetPlate} from './streetPlate.js';
import {lastLocal} from './chiefsLocal.js';
import fronts from './surfaces/rain-street.webp';

// Across the railway, four storeys. A different setback for each shop
// gives parallax between the balconies, pipes, cables and signs.
export function nightWindows(T,scene){
 const {box,finish}=scenery(T,scene);
 const pos=[],uv=[],idx=[],gain=[];
 const loaded={value:0},time={value:0};
 const map=streetPlate(T,fronts,new T.Texture(),()=>{loaded.value=1});
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 for(const [side,street] of [[0,[
   [-12.67,-14.71,4.88,4.88,3],[-8.71,-12.26,3.22,7.95,0],
   [-4.30,-14.71,5.76,4.8,2],[-.12,-12.34,2.562,6.716,1],
   [3.281,-11.04,3.43,1.013,0],[6.92,-9.96,3.97,5.527,3],
   [10.505,-13.07,3.316,5.09,1]
 ]],[1,[
   [-11.985,11.21,3.3,6.68,2],[-5.363,12.25,2.61,4.412,0],
   [-2.062,10.04,3.99,6.349,1],[1.794,9.231,3.68,5.808,2],
   [5.378,11.21,3.46,4.565,3],[8.51,10.49,2.817,7.68,0]
 ]]]){
   for(const [x,d,w,h,tile] of street){
     const span=12.118;
     function part(cx,cy,cz,a,b,c,col){
       if(side)box(d-cz,cy,cx,c,b,a,col);
       else box(cx,cy,d+cz,a,b,c,col)
     }
     const first=pos.length/3;
     for(const [i,j] of [[0,0],[1,0],[0,1],[1,1]]){
       const at=x+w*(i-.5),y=h+span*(j-1);
       if(side)pos.push(d,y,at);else pos.push(at,y,d);
       uv.push((tile+.04+.92*i)*.25,.004+.992*j);
       gain.push((.82+.23*Math.cos(x*.79))*(.67+.29*j))
     }
     for(const k of [0,1,2,2,1,3])idx.push(first+k);
     part(x,h-span*.5,-1.068,w,span,2.12,0x122235);
     part(x,h,.03,w+.14,.123,.304,0x28394c);
     part(x,h+.073,.055,w+.09,.045,.26,0x475773);
     const pipe=0x25303b;
     part(x+w*.473,h-.5*span,.114,.057,span,.074,pipe);
     for(let j=0;j<4;j++){
       const y=h-2.708-3.022*j;
       part(x+w*.473,y,.114,.096,.051,.097,0x536176);
       if((tile===0&&(j===0||j===2))||(tile===2&&j===1)){
         part(x,y-.219,.233,.885*w,.102,.49,0x131b23);
         part(x,y+.586,.456,.876*w,.035,.036,0x536477);
         for(let b=-8;b<=8;b++)part(x+b*.054*w,y+.187,.456,.022,.818,.023,0x141e2b)
       }
     }
   }
 }
 // A break between roofs keeps the tower visible from the stage.
 for(const x of [1.725,1.917,2.109]){
   box(x,1.185,-11.513,.128,.348,.144,0x263646);
   box(x,1.372,-11.513,.163,.028,.173,0x495769)
 }
 box(4.7,1.432,-11.675,.072,.84,.08,0x2e3943);
 box(4.7,1.84,-11.675,.29,.029,.04,0x33434e);
 // Port Nami's suspended coffee sign and its bracket are closer than
 // the flats. There is a real back and a return around each long edge.
 box(4.446,2.091,-6.91,.26,5.43,1.08,0x102034);
 box(3.732,2.39,-6.394,.651,1.849,.178,0x3d2028,0,-.25);
 box(6.789,1.62,-2.8,.158,2,.718,0x13222a);
 box(6.287,2.21,.35,.164,1.55,.601,0x2d2937);
 const train=lastLocal(T,scene,box);
 scene.userData.localTrain=train.arrival;
 finish();
 const walls=new T.BufferGeometry();
 walls.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 walls.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 walls.setAttribute('gain',new T.Float32BufferAttribute(gain,1));
 walls.setIndex(idx);
 scene.add(new T.Mesh(walls,new T.ShaderMaterial({
   uniforms:{map:{value:map},loaded},
   vertexShader:`
     attribute float gain;
     varying float light;
     varying vec3 p;
     varying vec2 st;
     void main(){
       light=gain;p=position;st=uv;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     uniform float loaded;
     uniform sampler2D map;
     varying float light;
     varying vec3 p;
     varying vec2 st;
     void main(){
       vec3 sampleLight=texture2D(map,st,.36).rgb;
       vec3 col=vec3(.024,.047,.087)+sampleLight*vec3(1.15,1.18,1.47)*light;
       col+=vec3(.11,.016,.005)*exp(-.535*length(p-vec3(3.7,2.39,-6.3)));
       gl_FragColor=vec4(mix(vec3(.026,.056,.104),col,loaded),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 })));
 // The same two scales of droplets cross both panes. The fast tail
 // disappears just behind a sliding bead as the glass wets again.
 const rain=new T.ShaderMaterial({
   uniforms:{time,train:train.arrival},transparent:true,depthWrite:false,
   vertexShader:`
     varying vec3 p;
     varying vec2 st;
     void main(){
       p=(modelMatrix*vec4(position,1.)).xyz;
       st=uv;
       gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
     }`,
   fragmentShader:`
     uniform float time,train;
     varying vec3 p;
     varying vec2 st;
     vec3 hash22(vec2 cell){
       vec3 v=fract(cell.xyx*vec3(.1031,.1030,.0973));
       v+=dot(v,v.yzx+33.33);
       return fract((v.xxy+v.yzz)*v.zyx);
     }
     vec3 wet(vec2 q,float ratio){
       vec3 seed=hash22(floor(q));
       vec2 delta=(fract(q)-.5+.588*(seed.xy-.5))*vec2(1.,ratio);
       float r=.019+.102*pow(seed.z,4.);
       float aa=min(.24,fwidth(q.y)*.47+.004);
       float mask=1.-smoothstep(r-aa,r+aa,length(delta));
       vec2 d=delta/r;
       float rim=exp(-6.*length(d-vec2(-.24,.59)))+.32*smoothstep(.52,.91,d.y);
       return vec3(mask,rim*mask,mask*smoothstep(-.08,.92,-d.y));
     }
     void main(){
       vec2 local=vec2(p.x+p.z,p.y);
       vec3 eye=normalize(cameraPosition-p);
       float slide=sin(time*.711)*.028;
       vec3 water=wet(local*19.,.846)+wet(local*43.+.36,.74)*.41;
       vec2 cell=vec2(local.x*16.21,local.y*1.79);
       vec3 seed=hash22(vec2(floor(cell.x),.5));
       cell.y+=seed.x*4.+time*(.4+seed.y*.54)+slide;
       vec2 d=fract(cell)-.5;
       d.x+=.7*(seed.z-.5)+.044*sin(p.y*17.+seed.y*7.);
       float streak=(1.-smoothstep(.0,.053,abs(d.x)))*step(.62,seed.x);
       float tail=streak*smoothstep(-.05,.031,d.y)*(1.-smoothstep(.03,.46,d.y));
       float run=streak*(1.-smoothstep(.006,.027,abs(d.y)));
       vec3 sky=vec3(.28,.57,.89);
       float edge=pow(abs(st.y-.52)*1.88,5.);
       float sheen=1.-abs(p.x>4.?eye.x:eye.z);
       float neon=exp(-length((p-vec3(3.71,2.29,-3.51))*vec3(1.46,.7,2.)));
       vec3 colour=sky*.122+vec3(.329,.04,.024)*neon;
       float offset=train-p.x;
       float passing=smoothstep(-2.,2.,offset)*(1.-smoothstep(45.,49.,offset));
       float streakLight=exp(-1.89*abs(p.y-1.161))*passing;
       colour+=vec3(.83,1.,.93)*streakLight*(.52+.28*sin(1.3*offset))*(.49+water.y*2.1+run);
       colour+=sky*(water.y*2.58+.29*run+.21*tail);
       colour*=1.-.92*min(1.,water.z);
       gl_FragColor=vec4(colour,clamp(.093+.15*sheen+.34*edge+.67*water.x+.52*run+.21*tail,0.,.95));
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
 });
 const front=new T.Mesh(new T.PlaneGeometry(3.35,2.48),rain);
 front.position.set(2.34,1.98,-3.42);scene.add(front);
 const side=new T.Mesh(new T.PlaneGeometry(4.2,2.48),rain);
 side.position.set(4.04,1.98,-1.33);side.rotation.y=-Math.PI/2;scene.add(side);
 return (t,dt)=>{time.value=t;return train.update(dt)}
}
