import {courtLighting,courtSand} from './courtyard.js';
import {reliefMap} from './relief.js';
import quartz from './surfaces/quartz.jpg';
import sundial from './surfaces/sundial.webp';
import {height,crest,border} from './terrain.js';
import {spindrift} from './spindrift.js';
import {sandBed,displacement} from './sandBed.js';
import {surfaceSun} from './sky.js';
const abs=Math.abs;
// Only the pressure field, footprints and wind change between visits.
// Keep the fixed grid on the CPU. Every scene owns its GPU buffers so
// leaving a district can still dispose the entire scene normally.
let grid,tiles;
const size=370;
function makeGrid(T){
 const n=size+1,geom=new T.BufferGeometry();
 const axis=new Float64Array(n),points=new Float32Array(n*n*3),indices=new Uint32Array(size*size*6);
 // Keep the exact Float32 coordinates of the rotated plane without building
 // a second, flat copy or recalculating the same warp for every vertex.
 for(let i=0;i<n;i++){
   const v=Math.fround(i*(1/size)-.5);
   axis[i]=v*264+Math.sign(v)*235*(2*abs(v))**2.6
 }
 for(let row=0,k=0;row<n;row++){
   const z=axis[row];
   const fold=T.MathUtils.smoothstep(z,48,96)*(1-T.MathUtils.smoothstep(z,216,270));
   const shift=crest(z)*fold;
   for(let col=0;col<n;col++){
     const x=axis[col]-shift,i=row*n+col;
     points[3*i]=x;points[3*i+1]=height(x,z);points[3*i+2]=z;
     if(row<size&&col<size){
       indices[k++]=i;indices[k++]=i+n;indices[k++]=i+1;
       indices[k++]=i+n;indices[k++]=i+n+1;indices[k++]=i+1
     }
   }
 }
 geom.setIndex(new T.BufferAttribute(indices,1));
 geom.setAttribute('position',new T.BufferAttribute(points,3));
 return traceSun(T,geom,n)
}

// The same vertices and normals meet on both sides of every tile. Only the
// index buffer is divided, so a phone can skip the sand behind the camera.
function divide(T){
 const parts=[],side=size/5,stride=size*6,pos=grid.attributes.position;
 const point=new T.Vector3();
 for(let y=0;y<size;y+=side)for(let x=0;x<size;x+=side){
   const index=new Uint32Array(6*side*side),box=new T.Box3();
   for(let row=0;row<=side;row++){
     for(let i=0;i<=side;i++)box.expandByPoint(point.fromBufferAttribute(pos,(y+row)*(size+1)+x+i));
     if(row===side)break;
     const start=(y+row)*stride+x*6;
     index.set(grid.index.array.subarray(start,start+side*6),row*side*6)
   }
   // Leave room for the worm to lift the surface in the vertex shader.
   box.max.y+=12;box.min.y-=12;
   parts.push({index,bounds:box.getBoundingSphere(new T.Sphere())})
 }
 return parts
}

export function traceSun(T,geom,n=geom.parameters.widthSegments+1){
 const pos=geom.attributes.position;
 // Trace the low sun once across the warped grid. Each row inherits the
 // horizon from the two upstream samples straddling this ray. The stored
 // height difference lets the shader soften just the boundary of the shade.
 const lee=new Float32Array(pos.count);
 for(let row=n;row<pos.count;row+=n){
   const dz=pos.getZ(row)-pos.getZ(row-n);
   let up=row-n;
   for(let i=row;i<row+n;i++){
     const x=pos.getX(i)-dz*surfaceSun[0]/surfaceSun[2];
     while(up<row-2&&pos.getX(up+1)<x)up++;
     const u=(x-pos.getX(up))/(pos.getX(up+1)-pos.getX(up));
     if(u<0||u>1)continue;
     const a=pos.getY(up)+lee[up],b=pos.getY(up+1)+lee[up+1];
     lee[i]=Math.max(0,a+(b-a)*u+dz*surfaceSun[1]/surfaceSun[2]-pos.getY(i))
   }
 }
 geom.setAttribute('lee',new T.BufferAttribute(lee,1));
 geom.computeVertexNormals();
 return geom
}

export function desertFloor(T,scene,noise,{twilight,lightAxis,moodWarm}) {
 grid??=makeGrid(T);
 const pos=grid.attributes.position;
 const bed=sandBed(T);
 const mat=new T.ShaderMaterial({
   lights:true,uniforms:T.UniformsUtils.merge([T.UniformsLib.lights,{
     map:{value:noise},hero:{value:new T.Vector3()},time:{value:0},windTime:{value:0},pass:{value:0},
     soleA:{value:new T.Vector4()},soleB:{value:new T.Vector4()},keel:{value:new T.Vector3(0,-1,0)},
     pulse:{value:new T.Vector4(0,0,-10,0)}
   }]),
   vertexShader:`
    #include <common>
    #include <shadowmap_pars_vertex>
    ${displacement}
    attribute float lee;
    varying float pressure;
    varying float cover;
    varying vec3 vPoint,vN;
    void main(){
      vec3 transformedNormal=normalMatrix*normal;
      vec4 worldPosition=modelMatrix*vec4(position,1.);
      vec3 dune=upheaval(worldPosition.xz);
      worldPosition.y+=dune.x;
      vPoint=worldPosition.xyz;
      vN=normalize(normal-normal.y*vec3(dune.y,0.,dune.z));
      cover=max(0.,lee-dune.x);
      vec2 d=vPoint.xz-shadeHead.xy;
      float contact=max(0.,1.-dot(d,d)*shadeHead.z);
      pressure=contact*contact*shadeHead.w+min(.33,max(0.,-.21*dune.x));
      #include <shadowmap_vertex>
      gl_Position=projectionMatrix*viewMatrix*worldPosition;
    }`,
   fragmentShader:`
    #include <common>
    #include <packing>
    #include <shadowmap_pars_fragment>
    uniform bool receiveShadow;
    #include <shadowmask_pars_fragment>
    uniform sampler2D map,quartz,daylight;
    uniform float scanned,dayReady;
    uniform vec3 hero,keel,lightAxis;
    uniform float time,windTime,twilight,moodWarm,pass;
    uniform vec4 pulse;
    varying float pressure;
    varying float cover;
    varying vec3 vPoint,vN;
    uniform vec4 soleA,soleB;
    ${courtSand}
    float imprint(vec2 p, vec4 foot){
      vec2 d=p-foot.xy;
      vec2 q=vec2(dot(d,foot.zw),dot(d,vec2(-foot.w,foot.z)))*vec2(5.4,9.);
      return exp(-dot(q,q)*.68);
    }
    float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    void main(){
      vec3 toPoint=vPoint-cameraPosition;
      // Let meadow tiles break the edge of the sand in whole blocks.
      if(pass==${border.valley.pass}. && abs(vPoint.z+${-border.valley.z}.)<39.9 && vPoint.x>${border.valley.x-70}. &&
         vPoint.x<${border.valley.x+2}.+floor(2.*hash(vec2(floor(vPoint.z),1.))))discard;
      if(pass==${border.circuit.pass}. && vPoint.x>${border.circuit.x+13}. && abs(vPoint.z)<85.)discard;
      float dist=length(toPoint);
      vec2 p=vPoint.xz;
      vec3 sun=lightAxis;
      vec3 a=texture2D(map,p*.012).rgb;
      vec3 b=texture2D(map,p*.07).rgb;
      vec3 grain=texture2D(map,p*.66).rgb;
      // Two generations of ripples. Small wavelets break up and rejoin on
      // the longer ridges. Filter each band at its own projected wavelength.
      vec2 flow=vec2(dot(p,vec2(-.38,.925)),dot(p,vec2(.925,.38)));
      vec3 drift=texture2D(map,flow*vec2(.009,.025)).rgb;
      vec3 stria=texture2D(map,flow*vec2(.144,.041)).rgb;
      float field=flow.x+1.38*a.r+.93*drift.r+.27*a.g+.13*sin(flow.y*1.28+flow.x*.44);
      float wave=field*10.4+2.5*stria.r+1.63*sin(.87*field+drift.g*2.9);
      float phase=field*27.3+4.2*b.r+stria.g*.62+sin(wave*.68);
      float broad=1.-smoothstep(.48,2.23,fwidth(wave));
      float fine=1.-smoothstep(.32,1.98,fwidth(phase));
      float slip=smoothstep(.33,.72,drift.r+.32*(b.r-.5)+.12*drift.g);
      float fork=phase*.81+drift.r*13.;
      float exposed=smoothstep(.22,.73,a.g*.32+b.r*.31+stria.r*.44);
      float band=broad*(.25+.75*slip)*(.41+.64*exposed);
      float lace=fine*(1.-.46*slip);
      float relief=band*(sin(wave)+.233*sin(2.*wave-.56)*broad)+.54*lace*(sin(phase)+.34*sin(fork));
      float gloss=pow(clamp(dot(normalize(toPoint),sun),0.,1.),9.);
      vec3 N=normalize(vN);
      // The dune crest can be a fraction of a pixel wide in the distance.
      // Shade its two faces analytically instead of following the mesh diagonals.
      float axis=p.y-133.;
      float flank=mod(p.x+.43*axis+9.*sin(axis*.042)+.65*sin(axis*.15)+62.5,125.)-62.5;
      float slope=mix(.31,-.65,smoothstep(-.46,.49,flank));
      float grade=.43+.378*cos(axis*.042)+.0975*cos(axis*.15);
      vec3 slopeNormal=normalize(vec3(-slope,1.,-slope*grade-.069));
      float ridge=(1.-smoothstep(1.,8.,abs(flank)))*smoothstep(85.,116.,p.y);
      N=normalize(mix(N,slopeNormal,.79*ridge));
      // Resolve the split ripple field in metres. The steep lip faces away
      // from the light and casts its own narrow stripe on the lee face.
      vec2 dx=dFdx(p),dy=dFdy(p);
      float area=dx.x*dy.y-dx.y*dy.x;
      // Differentiate phase, then apply the band limits. Differentiating
      // the filtered heights would also differentiate fwidth at grazing angles.
      vec2 derivative=vec2(dFdx(wave),dFdy(wave))*(.011*band)*(cos(wave)+.466*broad*cos(2.*wave-.56));
      derivative+=vec2(dFdx(phase),dFdy(phase))*(.0041*lace)*(cos(phase)+.275*cos(fork));
      vec2 gradient=(dy.yx*derivative.x-dx.yx*derivative.y)*vec2(1.,-1.)*sign(area)/max(.0000001,abs(area));
      float footprint=max(length(dx),length(dy));
      vec2 ripple=clamp(gradient,-.19,.19)*(1.-smoothstep(.093,.31,footprint));
      // A hard landing excites a short wave. The softer Singing Flats
      // carry the same vibration far enough to reach the animal.
      float front=0.,age=time-pulse.z;
      if(age>=0.&&age<2.5&&pulse.w>0.){
        vec2 delta=p-pulse.xy;
        float r=length(delta),call=step(1.01,pulse.w);
        float edge=r-age*mix(5.,15.,call)+.46*(b.r-.5);
        float u=edge*mix(3.2,1.62,call);
        float first=exp(-u*u),echo=.42*exp(-(u+2.9)*(u+2.9));
        float energy=pulse.w*(1.-smoothstep(.04,mix(.63,2.5,call),age));
        front=(first+echo)*energy;
        ripple-=delta/max(r,.04)*(.55*energy*(u*first+(u+2.9)*echo));
      }
      // The wind combs open faces. On the lee side packed sand interrupts the ridges.
      vec3 crust=texture2D(quartz,p*.324+drift.gb*.087).rgb-.5;
      float fines=scanned*(1.-smoothstep(3.,27.,dist));
      float combed=smoothstep(.27,.72,drift.g*.62+stria.g*.38);
      ripple*=.22+.57*combed;
      ripple+=crust.gb*fines*.66;
      vec3 micro=normalize(N-vec3(ripple.x,0.,ripple.y));
      float irradiance=dot(N,sun);
      // The moving shadow camera only covers about 60 metres. Let the
      // long shadows survive its edge. Ignore the static surface wherever
      // the sand is lifting and use the displaced receiver there instead.
      vec3 day=texture2D(daylight,p/704.+.5).rgb;
      float steady=dayReady*(1.-smoothstep(.01,.24,pressure))*(1.-smoothstep(326.,349.,max(abs(p.x),abs(p.y))));
      float reach=smoothstep(11.,26.,distance(p,hero.xz));
      float openSun=1.-smoothstep(.015,.74,cover);
      float mapped=mix(openSun,day.r,steady*reach);
      float shade=getShadowMask()*mapped;
      float direct=dot(micro,sun);
      float beam=smoothstep(-.03,.62,mix(irradiance,direct,.78))*shade;
      float bounce=smoothstep(-.76,.47,irradiance)*(.58+.42*exp(-cover*.55));
      vec3 umber=mix(vec3(.166,.149,.161),vec3(.505,.367,.28),bounce);
      // Reflected sky cools the slip face. Near a sharp lip, fine sand
      // blowing into shadow still catches the last sliver of direct sun.
      float lee=smoothstep(.09,.52,-irradiance);
      umber+=lee*vec3(.019,.051,.086);
      float lip=exp(-abs(flank)*1.32)*ridge;
      vec3 gold=mix(vec3(.815,.594,.375),vec3(1.,.838,.626),sqrt(beam));
      vec3 sand=mix(umber,gold,pow(beam,.57));
      sand+=vec3(.032,.066,.093)*gloss*beam;
      sand+=vec3(.032,.027,.021)*relief*(.18+.82*combed)*(.64+.42*beam);
      sand*=1.+crust.r*fines*(.207+.18*(1.-combed));
      sand+=vec3(.21,.146,.073)*front;
      // Coarse iron-rich layers gather in the hollows. Fine quartz
      // catches on the upper edge of each band of compacted grains.
      float iron=(a.r-.5)*1.48+(b.r-.5)*.72+(grain.g-.5)*.52+(b.b-.5)*.39;
      float sorted=(stria.r-.5)*.76+(stria.g-.5)*.17;
      sand+=vec3(.147,.129,.096)*(iron+sorted)*(.72+.31*bounce);
      sand-=vec3(.065,.083,.078)*smoothstep(.55,.83,a.g*.51+b.r*.49)*(.9-.6*beam);
      // Mica reflects only when the sun and eye share a half-vector close
      // to the flake normal. Unresolved grains contribute a quiet sheen.
      vec2 grit=texture2D(map,p*.166).gb;
      vec3 eye=-toPoint/max(.001,dist);
      vec3 halfway=normalize(sun+eye+vec3(0.,.0001,0.));
      vec3 flake=normalize(micro+vec3(grit.x-.5,0.,grain.g-.5)*.52);
      float visible=shade*smoothstep(.01,.21,direct)*smoothstep(.018,.31,dot(eye,micro));
      float resolved=1.-smoothstep(.003,.023,footprint);
      float mica=visible*mix(.047*pow(max(.0,dot(micro,halfway)),11.),
        smoothstep(.753,.971,grit.y)*pow(max(.0,dot(flake,halfway)),42.),resolved);
      sand+=vec3(.084,.073,.047)*(grit.y-.5);
      vec2 stream=flow*vec2(.022,.29)-vec2(windTime*.091,0.);
      float veil=texture2D(map,stream+vec2(drift.g*.15,drift.r*.22)).r;
      float blown=smoothstep(.47,.79,veil)*smoothstep(.36,.71,drift.r);
      sand+=vec3(.158,.131,.093)*blown*(.48+.87*gloss)*(.42+.58*shade);
      sand+=lip*vec3(.175,.127,.071)*(.38+blown)*(1.-smoothstep(.13,.84,footprint));
      // Contact shade sits under the hull even when the low sun throws
      // its cast shadow several metres down the slope.
      vec2 local=p-hero.xz;
      vec2 pod=vec2(dot(local,keel.xy),dot(local,vec2(-keel.y,keel.x)));
      float hull=dot(pod*vec2(.77,1.04),pod*vec2(.77,1.04));
      float shadeAtFeet=mix(.45*exp(-2.6*length(local)),.52*exp(-hull),keel.z);
      sand*=mix(1.,.56+.44*day.g,steady);
      sand+=vec3(.34,.19,.096)*day.b*steady*(1.-beam);
      // Sharp amber lips on a cool slip face, before aerial perspective.
      sand*=mix(vec3(1.),vec3(.863,.765,.733),steady*(1.-mapped)*.78);
      sand=courtyardSand(sand,vPoint,beam);
      sand*=(1.-pressure)*(1.-shadeAtFeet*exp(-max(0.,hero.y-vPoint.y)));
      sand+=vec3(.266,.227,.166)*mica*(1.-smoothstep(.46,.93,sand.g)*.74);
      // Wind wears away paired wheel ruts. The north route forks around
      // Sunport to the city. The old east-west crossing joins the two gates.
      if(dist<108.){
        float north=-p.y;
        float road=abs(p.x-${border.city.x}.*smoothstep(18.,163.,north));
        float port=abs(p.x)+max(0.,north-123.);
        float bend=6.*smoothstep(12.,64.,abs(p.x))*(1.-smoothstep(72.,192.,abs(p.x)));
        float crossing=abs(p.y+4.+14.*smoothstep(0.,210.,-p.x)-4.*smoothstep(0.,185.,p.x)-bend);
        float lane=min(min(port,road),crossing);
        float gap=lane-1.2+.23*(b.r-.5)+.67*(a.r-.5)+.047*relief;
        float tread=1.-smoothstep(.065,.26+min(.24,footprint),abs(gap));
        float erosion=.19+.81*smoothstep(.21,.76,a.r+.44*(drift.g-.5)+sorted*.43);
        float rim=1.-smoothstep(.0,.12,abs(abs(gap)-.26));
        float worn=(.25*tread-.075*rim+.055*(1.-smoothstep(1.9,3.1,lane)))*erosion;
        sand*=1.-worn*(1.-smoothstep(63.,108.,dist))*(1.-smoothstep(19.,48.,p.y));
      }
      if(dist<12.&&min(soleA.x,soleB.x)<900.){
        float occlusion=max(soleA.x<900.?imprint(p,soleA):0.,soleB.x<900.?imprint(p,soleB):0.);
        sand*=1.-.57*occlusion;
      }
      // Deeper dust gathers below the ridgelines. Integrate a falloff in
      // height along the eye ray so near crests stay clear on the descent.
      float depthBelow=1.-smoothstep(-5.,18.,.33*cameraPosition.y+.67*vPoint.y);
      float density=mix(.0087,.00393,smoothstep(40.,128.,hero.z));
      float dust=1.-exp(-max(0.,dist-6.)*density*(.76+.62*depthBelow));
      vec3 fog=mix(vec3(.819,.675,.552),vec3(1.,.803,.572),gloss);
      sand=mix(sand,fog,dust*.87);
      sand+=vec3(.039,.072,.078)*dust;
      float aerial=smoothstep(63.,132.,cameraPosition.y);
      sand=mix(sand,vec3(.86,.681,.51),smoothstep(150.,438.,dist)*.67);
      sand=mix(sand,vec3(.989,.76,.52),aerial);
      sand+=vec3(.039,.027,.022)*gloss;
      sand*=1.+moodWarm*vec3(.12,.035,-.08)*(.35+.65*beam)*(1.-twilight);
      sand*=mix(vec3(1.),vec3(.29,.35,.55),twilight);
      // The north window throws warm light onto sand past the sill.
      vec2 house=vPoint.xz-vec2(-146.,118.);
      if(max(abs(house.x-1.),abs(house.y-1.))<8.&&dist<120.){
        float gap=abs(house.x);
        float sunroom=(1.-smoothstep(2.4,5.3,gap))*smoothstep(-3.9,2.,house.y);
        float pane=1.-.72*(1.-smoothstep(.03,.21,abs(gap-1.23+.12*house.y)));
        float shelf=1.-.69*smoothstep(1.54,2.27,gap);
        float front=sunroom*pane*shelf;
        float light=1.-smoothstep(.18,2.87,length(vec2(gap-1.36,house.y-1.86)));
        float porch=1.-smoothstep(.43,2.29,length(house-vec2(5.99,4.99)));
        float pool=front*.72+light*light*.9+porch*porch*.87;
        sand+=vec3(.51,.274,.103)*pool*(.11+.89*twilight);
      }
      gl_FragColor=vec4(sand+(hash(gl_FragCoord.xy)-.5)*.022,1.);
      gl_FragColor=sRGBTransferEOTF(gl_FragColor);
      #include <colorspace_fragment>

    }`
 });
 const attributes={};
 for(const [name,a] of Object.entries(grid.attributes))attributes[name]=new T.BufferAttribute(a.array,a.itemSize);
 const parts=scene.userData.touchAuto||scene.userData.lowPower?(tiles??=divide(T)):[{index:grid.index.array}];
 for(const {index,bounds} of parts){
   const geom=new T.BufferGeometry();
   for(const [name,a] of Object.entries(attributes))geom.setAttribute(name,a);
   geom.setIndex(new T.BufferAttribute(index,1));
   if(bounds)geom.boundingSphere=bounds.clone();
   const field=new T.Mesh(geom,mat);field.receiveShadow=true;scene.add(field)
 }
 const map=reliefMap(T,scene,sundial);
 map.plate.wrapS=map.plate.wrapT=T.ClampToEdgeWrapping;
 mat.uniforms.daylight={value:map.plate};mat.uniforms.dayReady=map.loaded;
 const scan=reliefMap(T,scene,quartz);
 mat.uniforms.quartz={value:scan.plate};mat.uniforms.scanned=scan.loaded;
 mat.uniforms.twilight=twilight;mat.uniforms.lightAxis=lightAxis;
 mat.uniforms.moodWarm=moodWarm||{value:0};
 const court=courtLighting(T);
 Object.assign(mat.uniforms,bed.uniforms,court.floors);
 const drift=spindrift(T,scene,pos,mat.uniforms,bed);
 return {...mat.uniforms,court,drift,bed,surfaceY:drift.surfaceY};
}
