import {rug} from './teaFurniture.js';
import {finishes as f} from './teaVessels.js';

// One metallised surface for the fixed tray and both moving vessels.
// The room shader supplies the bronze reflections from the real awning.
// Finer tool marks live in the turned piece's own coordinate system.
export function teaLight(T){
 const patina=new Uint8Array(128*128);
 let state=731;
 for(let k=0;k<patina.length;k++){
   state=Math.imul(1664525,state)+1013904223|0;
   patina[k]=state>>>24
 }
 const grain=new T.DataTexture(patina,128,128,T.RedFormat);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;
 grain.minFilter=T.LinearMipMapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
 const metal=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide});
 const contacts=new T.Vector4(.1,0,0,0),water=new T.Vector4();
 metal.userData.reflection='steps';metal.hammerMap=grain;
 metal.onBeforeCompile=program=>{
   const input=`varying vec3 field,tool;`;
   Object.assign(program.uniforms,{hammered:{value:grain},contact:{value:contacts},water:{value:water}});
   program.vertexShader=input+`
     attribute vec3 finish;
     uniform vec4 water;
   `+program.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     field=finish;tool=position;
     if(finish.z==${f.liquid}. && position.y<.01){
       float r=length(position.xz);
       transformed.y+=.0019*water.y*sin(392.*r-23.*water.x)*(1.-smoothstep(.003,.064,r));
     }
   `);
   program.fragmentShader=input+`
     uniform highp sampler2D hammered;
     uniform vec4 contact;
     uniform vec4 water;
     float h(vec2 uv){return texture2D(hammered,uv).r-.5;}
     float ring(float f){
       return (1.-smoothstep(.18,1.12,fwidth(f)))*sin(f);
     }
     float occlude(vec2 d,float r,float lift){
       float x=max(0.,length(d)-r);
       return (1.-smoothstep(.0,.089+lift,x))*.51*exp(-lift*13.)+
         (1.-smoothstep(.0,.013+lift,x))*.36*exp(-lift*67.);
     }
   `+program.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     vec3 q=tool;
     float kind=floor(field.z+.5);
     bool brass=kind==${f.tin}.;
     bool walnut=kind==${f.wood}.;
     bool pottery=kind==${f.glaze}.;
     bool tray=kind==${f.table}.;
     bool tea=kind==${f.liquid}.;
     bool pour=kind==8.;
     bool glove=kind==${f.hide}.;
     vec2 p=q.xz+q.y*vec2(.44,1.59);
     float a=h(p*1.73),b=h(p*7.32),c=h(p*18.3);
     float rough=.39,relief=0.,dark=1.;
     if(kind==${rug}.){
       // Worn indigo and red madder. Snap the points of the diamonds
       // to the stitch grid. Fade the fine threads at walking distance.
       vec2 uv=field.xy*2.-1.;
       vec2 d=abs(uv);
       vec3 ink=vec3(.012,.029,.034),red=vec3(.195,.041,.029);
       vec3 gold=vec3(.41,.191,.07),bone=vec3(.55,.39,.247);
       float band=min(1.-d.x,(1.-d.y)*.819);
       float warp=ring(2251.*uv.x+.47*b),weft=ring(1734.*uv.y+a);
       vec2 stitch=floor(uv*vec2(121.,99.)+.5)/vec2(121.,99.);
       vec2 repeatMotif=abs(fract(stitch*vec2(2.,2.5)+.5)-.5);
       float r=repeatMotif.x+repeatMotif.y;
       vec3 wool=r<.075?bone:r<.135?ink:r<.213?gold:r<.268?ink:r<.335?red*.58:r<.38?bone:red;
       if(band<.19){
         float l=abs(band-.108),s=(1.-d.x)<(1.-d.y)*.819?uv.y*11.:uv.x*13.;
         float bead=abs(fract(s)-.5)+l*7.6;
         wool=l<.046?(bead<.137?red:bead<.341?bone:ink):l<.056?gold:l<.074?red:l<.082?ink:bone;
         if(band<.019)wool=ink;
       }
       wool=mix(wool,vec3(.16,.075,.048),smoothstep(.024,.105,fwidth(uv.x)+fwidth(uv.y)));
       float feet=length(q.xz-vec2(.472,.537));
       float worn=smoothstep(.145,.412,abs(a)*.57+.24*b+.19*c+.143*max(d.x,d.y));
       wool=mix(wool,vec3(.45,.268,.147),.43*worn);
       diffuseColor.rgb*=wool*(.89+.18*warp+.25*weft+.46*c+.26*b)*(.18+.82*smoothstep(.354,.398,feet));
       relief=.0006*warp+.00068*weft+.0013*b;
       dark=(.45+.55*smoothstep(.212,.646,feet))*(.25+.75*smoothstep(.349,.377,feet));
       dark*=.46+.54*smoothstep(.083,.371,length(q.xz));
       rough=.96;
     }else if(brass||tray){
       float r=length(q.xz-vec2(.472,.537));
       float angle=atan(q.x-.472,q.z-.537+.00001);
       float turned=ring((tray?r:q.y)*2960.+1.7*a);
       float tarnish=smoothstep(.038,.341,a+.34*b+.29*h(p*.212));
       float hammer=sin(493.*p.x+2.*a)*sin(424.*p.y-1.4*a);
       if(tray){
         float band=1.-smoothstep(.005,.008,abs(r-.412));
         float stamp=band*smoothstep(.1,.93,cos(92.*angle+110.*abs(r-.412)));
         float inlay=(1.-smoothstep(.0006,.0016,abs(r-.242-.013*sin(angle*29.))))*smoothstep(.71,.73,q.y);
         dark-=.43*stamp+.33*inlay;
         dark*=1.-occlude(q.xz-vec2(.364,.405),.102,contact.x);
         dark*=1.-occlude(q.xz-contact.yz,.042,contact.w);
         dark*=1.-occlude(q.xz-vec2(.59,.785),.041,0.);
         dark*=1.-water.w*occlude(q.xz-vec2(.179,.779),.07,0.);
         vec2 corner=max(vec2(0.),abs(q.xz-vec2(.791,.405))-vec2(.096,.066));
         dark*=.43+.57*smoothstep(.001,.017,length(corner));
         diffuseColor.rgb=mix(vec3(.117,.142,.124),diffuseColor.rgb*vec3(.54,.9,1.36),.55+.23*a);
         diffuseColor.rgb*=.75+.25*smoothstep(.08,.42,r);
         relief-=.0004*stamp+.00023*inlay;
       }else{
         float scroll=1.-smoothstep(.0005,.0018,abs(q.y-.008*sin(32.*atan(q.x,q.z+.00001))));
         dark*=1.-.59*scroll;
         dark*=.77+.23*smoothstep(-.17,-.058,q.y);
       }
       diffuseColor.rgb*=dark*(1.+.094*turned+.12*hammer+.23*c-.46*tarnish);
       diffuseColor.rgb+=vec3(.004,.026,.018)*tarnish;
       rough=(tray?.41:.277)+.18*tarnish+.05*hammer+.078*b;
       relief+=.00026*a+.000041*c+.000032*turned;
     }else if(pottery){
       float slip=ring(769.*q.y+1.2*a);
       float fleck=smoothstep(.276,.435,c+.29*b);
       diffuseColor.rgb*=(.956+.126*a+.04*slip-.61*fleck)*(.683+.317*smoothstep(.0,.038,min(q.y,abs(q.y-.735))));
       rough=.24+.12*b+.16*fleck;
       relief=.00018*a+.000045*slip-.00013*fleck;
     }else if(tea){
       vec2 r=q.xz;
       float wave=ring(392.*length(r)-23.*water.x);
       diffuseColor.rgb*=1.18+.29*wave*water.y;
       rough=.106;
       relief=.00045*water.y*wave+.00023*r.y;
     }else if(walnut){
       diffuseColor.rgb*=.91+.43*h(p*vec2(.87,6.64))+.12*c;
       rough=.39;
       relief=.00015*a;
     }else if(pour){
       float surface=sin(89.*field.y-113.*water.x);
       diffuseColor.rgb*=.94+.27*surface;rough=.129;
       relief=.000113*surface+.00011*a;
     }else if(glove){
       diffuseColor.rgb*=.93+.53*b+.31*c;
       relief=.00038*b+.00013*c;
       rough=.69+.17*a;
     }else{
       diffuseColor.rgb*=1.+.28*sin(46.*field.y+5.*abs(field.x-.5));
       rough=.341;
     }
     roughnessFactor=rough;
   `).replace('#include <metalnessmap_fragment>',`
     #include <metalnessmap_fragment>
     metalnessFactor=brass?.66:tray?.486:pottery?.114:tea?.118:.026;
   `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     // Surface gradients keep the hammering on the moving kettle.
     vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
     vec3 tangent=cross(dpdy,normal),binormal=cross(normal,dpdx);
     float det=dot(dpdx,tangent);
     vec3 bump=dFdx(relief)*tangent+dFdy(relief)*binormal;
     normal=normalize(normal-.59*sign(det)*bump/max(1.e-9,abs(det)));
   `).replace('#include <opaque_fragment>',`
     if(kind==${rug}.)outgoingLight*=dark;
     if(tray){
       // Contact attenuates specular as well as diffuse. The broad patch
       // beneath the kettle softens as the base leaves the tray.
       outgoingLight*=vec3(.74,.87,.924)*(.278+.722*dark);
     }
     if(pour){
       float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
       float ribbon=smoothstep(.735,.957,cos(11.*normal.x+.49*sin(34.*field.y-46.*water.x)));
       outgoingLight=outgoingLight*.28+vec3(.321,.104,.009)*(1.-rim)+vec3(1.,.78,.526)*(rim*.47+ribbon*.39);
     }
     // As the guest brings the tea past the lip of the shade, a strip
     // of sky travels across the glaze and their knuckles.
     if(water.z>0.&&(pottery||glove||tea||kind==${f.leaf}.)&&q.y<.14){
       vec3 facing=inverseTransformDirection(normal,viewMatrix);
       float open=smoothstep(.065,.46,water.z+q.z*.96-q.x*.43);
       float key=max(0.,dot(facing,vec3(.38,.57,.72)));
       vec3 glint=reflect(-normalize(vViewPosition),normal);
       float edge=pow(max(0.,dot(glint,vec3(-.245,.334,.91))),49.);
       outgoingLight+=open*(diffuseColor.rgb*(.14+1.22*key)+vec3(.84,.66,.457)*edge*(glove?.048:.86));
     }
     if(brass)outgoingLight*=vec3(.85,.893,.918);
     #include <opaque_fragment>
   `)
 };
 return {metal,contacts,water}
}
