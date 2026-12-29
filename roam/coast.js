import {cabanas} from './beachCanvas.js';
import {streetWater,surfaceWake} from './streetWater.js';
import {streetLamps} from './streetGloss.js';
import {finish} from './stock.js';
import oceanLight from './surfaces/city-lights.webp';
import {model,poleFinish} from './streetMetal.js';
import {repairs} from './roadBed.js';
import {pave} from './footpath.js';
import {streetPlate} from './streetPlate.js';
import {avenuePalms} from './portPalms.js';
import cloudPlate from './surfaces/breakwater.jpg';
import {headland} from './portHills.js';
import asphaltMap from './surfaces/pavement.jpg';
import asphaltFinish from './surfaces/pavementR.jpg';
import concreteMap from './surfaces/footpath.jpg';
import concreteFinish from './surfaces/footpathR.jpg';

const sky=`
 varying vec3 ray;
 uniform sampler2D clouds;
 uniform float uSunElev,uNight;
 uniform vec3 uMoodSky,uMoodHorizon;
 void main(){
   vec3 d=normalize(ray),sun=normalize(vec3(-.21,uSunElev,-1.));
   float h=max(0.,d.y),r=length(d-sun);
   vec2 bearing=normalize(d.xz+vec2(.000001));
   float warm=exp(-r*2.47)*(1.-.82*uNight);
   // The plate is the top half of Keith's photograph. Remap the original
   // sky row (.596) and its vertical pitch into the cropped texture.
   // Two continuous horizontal projections keep the seam out of the sky.
   vec2 uv=vec2(.5+.47*bearing.x,.192+1.14*h);
   vec3 cloud=texture2D(clouds,uv).rgb;
   vec3 reverse=texture2D(clouds,vec2(.5+.46*bearing.y,uv.y+.027)).rgb;
   cloud=mix(cloud,reverse,.45*smoothstep(.45,.95,abs(bearing.x)));
   vec3 zenith=mix(vec3(.044,.154,.366),vec3(.276,.474,.832),exp(-h*2.43))*uMoodSky;
   float deck=(1.-smoothstep(.49,.72,h))*smoothstep(.022,.118,h)*step(.01,dot(cloud,cloud));
   vec3 c=mix(zenith,cloud*cloud*vec3(1.01,1.,1.09)*mix(vec3(1.),uMoodSky,.85),.62*deck);
   c=mix(c,uMoodHorizon,.81*exp(-h*7.3));
   float sunVis=smoothstep(-.05,.06,uSunElev);
   c+=vec3(.415,.187,.062)*warm+vec3(.06,.042,.034)*exp(-h*10.)*(1.-.65*uNight);
   c+=(vec3(1.31,.77,.32)*exp(-r*13.)+vec3(1.66,.799,.353)*exp(-r*41.))*sunVis;
   c=mix(c,vec3(28.,20.,12.),(1.-smoothstep(.0108,.013,r))*sunVis);
   if(uNight>.01){
     vec2 sp=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)))*210.;
     float st=step(.989,hash(floor(sp)))*(1.-smoothstep(0.,.42,length(fract(sp)-.5)));
     c+=vec3(.88,.93,1.)*st*smoothstep(.14,.38,h)*uNight*.85;
   }
   // The mountains beyond the coast. Leave open sky over the western bay.
   for(int i=0;i<3;i++){
     float k=float(i);
     vec2 ridge=bearing*(4.4+1.6*k)+vec2(2.9,6.7)*k;
     float high=(.042+.123*strata(ridge)-.033*k)*(.58+.42*smoothstep(-.93,-.17,bearing.x));
     float facets=n(ridge*6.+vec2(15.,-8.)*h);
     vec3 rock=mix(vec3(.601,.428,.412),vec3(.102,.131,.183),.315*k)*mix(vec3(1.),uMoodSky,.72);
     rock+=warm*vec3(.405,.2,.096)+.039*(facets-.5)*(1.-.5*uNight);
     rock=mix(rock,mix(vec3(.76,.471,.378),uMoodHorizon,clamp(uNight*1.1,0.,1.)),.32*smoothstep(.0,.058,high-h));
     c=mix(c,rock,(1.-smoothstep(high-.0008,high+.0008,d.y))*.93);
   }
   if(d.y<0.)c=mix(c,vec3(.21,.322,.445)*mix(vec3(1.),uMoodSky,.8),smoothstep(.0,.032,-d.y));
   gl_FragColor=vec4(max(c,0.),1.);
   #include <colorspace_fragment>
 }`;

const asphalt=repairs+surfaceWake+`
 #include <common>
 #include <packing>
 #include <shadowmap_pars_fragment>
 uniform bool receiveShadow;
 #include <shadowmask_pars_fragment>
 varying vec3 wp;varying vec4 clip;varying float apron;
 uniform sampler2D reflections;
 uniform sampler2D shade;
 uniform sampler2D pavement,pavementR,concrete,concreteR;
 uniform float uSunElev,uNight;
 uniform vec3 uMoodHorizon;
 // The scan stores albedo variation in R and tangent-space normal XY in GB.
 // The larger, rotated second sample breaks the repetition on a long drive.
 vec3 mineral(sampler2D scan,vec2 uv){
   vec3 a=texture2D(scan,uv).rgb;
   vec3 b=texture2D(scan,uv.yx*.63+.46).rbg;
   vec3 surface=mix(a,b,.33);
   return dot(surface,surface)<.001?vec3(.5):surface;
 }
 float highlight(vec3 eye,vec2 slope,float rough){
   vec3 halfway=normalize(eye+normalize(vec3(-.21,max(.04,uSunElev),-1.)));
   float nh=max(0.,dot(halfway,normalize(vec3(slope.x,1.,slope.y))));
   float a2=rough*rough*rough*rough;
   float div=nh*nh*(a2-1.)+1.;
   return a2/max(.001,div*div);
 }
 uniform vec2 visitor;
 uniform vec4 tail,wake;
 float stripe(float v,float w){return 1.-smoothstep(w,w+max(.008,fwidth(v)),abs(v));}
 void main(){
   vec2 p=wp.xz,uv=clip.xy/clip.w*.5+.5;
   if(p.y>69.4&&p.x> -8.5)discard;
   // The service stair is below the slab between Afterglow and Daybreak.
   if(p.x>15.44&&p.x<17.54&&p.y> -5.68&&p.y<1.45)discard;
   uv.x=1.-uv.x;
   vec3 v=normalize(cameraPosition-wp);
   float d=distance(cameraPosition,wp);
   vec2 slice=abs(mod(p+vec2(15.,0.),vec2(30.,40.))-vec2(15.,20.));
   float curb=apron>=0.?4.68+apron:min(slice.x,slice.y),crossing=max(slice.x,slice.y);
   float pixel=max(length(dFdx(p)),length(dFdy(p)));
   float dust=mix(n(p*87.),.5,smoothstep(.003,.018,pixel));
   float salt=mix(n(p*29.),.5,smoothstep(.009,.056,pixel));
   float aggregate=strata(p*.83);
   vec2 bakedLight=texture2D(shade,(p-vec2(-55.,-84.))/vec2(132.,156.)).rg;
   float baked=bakedLight.r;
   float light=baked;
   #if NUM_DIR_LIGHT_SHADOWS > 0
     light=mix(getShadowMask()*mix(.12,1.,bakedLight.g),baked,smoothstep(17.,24.,length(p-visitor)));
   #endif
   float roll=36.*(smoothstep(24.,35.,p.y)*(1.-smoothstep(54.,69.,p.y))+smoothstep(22.,33.,-p.y)*(1.-smoothstep(43.,54.,-p.y)));
   float bay=smoothstep(2.,30.,roll)*(1.23*sin(.41*p.y)+1.52*cos(.204*p.y));
   float edge=p.x+8.5+roll+bay+.67*(aggregate-.5);
   bool pier=(abs(p.y-19.)<5.||abs(p.y+59.)<5.)&&p.x>-33.;
   vec3 c;
   if((edge>0.||pier)&&p.x<71.&&p.y>-81.){
     if(p.x< -8.5){
       // Wind drives little hooked ridges along the dry beach. At the
       // tideline the pores fill with water and the crests wash away.
       float dry=smoothstep(.38,4.5,edge+.67*aggregate);
       vec2 streak=vec2(.851*p.x+.524*p.y,.851*p.y-.524*p.x);
       float comb=streak.y*21.+3.2*sin(.82*streak.x)+4.6*n(streak*.67);
       float hook=sin(comb)+.54*sin(comb*1.12+.62*streak.x)+.27*sin(2.*comb-.5);
       float relief=(1.-smoothstep(.043,.129,pixel))*(.64+.36*n(p*.45));
       vec3 quartz=mineral(concrete,streak*.433);
       float mottling=.34*aggregate+.17*salt+.21*dust+.28*quartz.r;
       c=mix(vec3(.567,.393,.238),vec3(.989,.831,.618),.04+.97*mottling);
       c*=1.+dry*relief*(.074*hook-.051*smoothstep(.88,1.43,hook));
       c*=.64+.36*dry;
       vec2 slope=.52*(quartz.gb-.5)+.081*hook*vec2(-.524,.851)*relief;
       float shimmer=highlight(v,slope,.28+.24*dry);
       c+=light*min(.72,shimmer*(.053-.034*dry))*vec3(1.,.81,.55);
       if(d<12.){
         float grit=hash(floor(p*318.));
         float flake=smoothstep(.951,.991,grit)*(1.-smoothstep(.002,.015,pixel));
         c+=light*flake*(.031+.28*dust)*vec3(1.,.921,.835);
         c*=1.-.31*(1.-smoothstep(.022,.055,grit))*(1.-smoothstep(.004,.018,pixel));
       }
       if(p.x> -22.&&p.y>=32.&&p.y<53.){
         c=vec3(.34,.319,.30)+.064*salt+.096*aggregate;
         c+=vec3(.55,.375,.079)*stripe(mod(p.y-32.,2.96),.075)*step(2.45,abs(p.x+15.25));
       }
       if(pier)c=mix(vec3(.44,.269,.21),vec3(.62,.43,.31),hash(floor(p*vec2(.36,2.5))));
     }else if(curb<4.68&&p.x> -4.68){
       vec3 grit=mineral(pavement,p/3.);
       float wear=texture2D(pavementR,p/3.).r-.77;
       float grain=.17*dust+.18*salt+.32*aggregate+.33*grit.r;
       c=vec3(.264,.254,.25)+.17*(grain-.5)+.31*(grit.r-.5);
       c*=1.-.26*smoothstep(3.82,4.74,curb);
       float scars=strata(p*vec2(.44,.24));
       // Tar seams follow the street. A few utility cuts have been resurfaced.
       vec2 road=slice.x<slice.y?p:p.yx;
       float seam=abs(fract(road.x*.421+.069*n(.33*p)+.021*aggregate)-.5);
       c*=1.-.21*stripe(seam,.005)*smoothstep(.32,.51,scars)*smoothstep(4.,6.,crossing);
       vec2 cell=road/vec2(2.28,6.7),id=floor(cell);
       float cut=repairCell(id);
       vec2 local=abs(fract(cell)-.5)*vec2(2.28,6.7);
       vec2 sides=local-vec2(.34+.61*repairCell(id+vec2(3.,-2.)),.64+2.19*repairCell(id+vec2(-5.,4.)));
       float border=max(sides.x,sides.y)+.139*(salt-.5)+.081*(aggregate-.5);
       float repair=step(.748,cut)*smoothstep(4.7,5.6,crossing)*(1.-smoothstep(.17,.57,pixel));
       float joint=1.-smoothstep(.014,.043+pixel,abs(border));
       float tar=1.-smoothstep(-.017-pixel,.017+pixel,border);
       c*=1.-repair*(joint*.31+tar*(.12+.17*scars));
       c+=.039*n(p*.325);
       float ruts=(1.-smoothstep(.08,.47,abs(abs(curb-2.25)-.813)))*smoothstep(3.,7.,crossing);
       c*=1.-(.091+.178*scars)*ruts;
       // Dark patches in the aggregate catch a broken reflection of the
       // shop fronts and sky. The roughest pavement has a wider glint.
       float polish=smoothstep(.39,.79,.62*scars+.31*aggregate+.14*ruts+.11*salt-.51*wear);
       // Water pools in short runs below the kerb. Keep the crossing and
       // its paint dry. The low water surface reflects a sharper shopfront.
       float lip=4.58-curb;
       float basin=poolDepth(road)+.079*(aggregate-.5)+.022*(grit.r-.5);
       float pool=smoothstep(.0,.044,lip)*(1.-smoothstep(basin-.034,basin+.028,lip*.47));
       pool*=smoothstep(5.8,8.6,crossing);
       polish=mix(polish,1.,pool);
       vec2 wobble=vec2(n(p*vec2(8.,2.)),n(p*vec2(2.,9.)))-.5;
       vec2 smear=(wobble+(grit.gb-.5)*1.44)*vec2(.037,.118)*(1.-.65*polish)*(1.-.84*pool);
       vec2 ripple=vec2(0.);
       if(tapCount>0&&pool>.15&&d<16.)ripple=wakeSlope(p)*pool*(1.-smoothstep(.02,.065,pixel));
       smear+=ripple*vec2(.036,.067);
       vec3 reflected=texture2D(reflections,clamp(uv+smear,.006,.994)).rgb;
       reflected+=texture2D(reflections,clamp(uv-.57*smear,.006,.994)).rgb;
       vec3 reflection=pow(max(vec3(0.),reflected*.5),vec3(.4545));
       float fresnel=pow(max(0.,1.-v.y),2.2);
       c=mix(c*(1.-.29*pool),reflection,(.058+.47*polish)*fresnel+pool*(.161+.195*fresnel));
       float gloss=highlight(v,(grit.gb-.5)*1.34+.04*wobble+.31*ripple,clamp(.63-.19*polish+.56*wear,.39,.72));
       c+=vec3(1.,.711,.429)*light*min(.92,gloss*(.022+.074*polish));
       c+=light*vec3(.094,.075,.046)*abs(dot(ripple,vec2(.47,.88)));
       // Reflect the working brake lamps in the polished wheel tracks.
       // The Altima has only one. Break the streaks up at aggregate scale.
       if(tail.z>0.){
         vec2 d=p-visitor;
         float back=dot(d,tail.xy)-2.04;
         if(back>0.&&back<5.){
           float lateral=dot(d,vec2(tail.y,-tail.x))+.115*wobble.x;
           float dx=abs(lateral)-.615;
           float fall=exp(-back*.92-dx*dx/(.022+.047*back));
           float wet=(.18+1.28*polish)*smoothstep(.18,.69,aggregate+.28*grit.r);
           c+=vec3(.96,.143,.057)*fall*wet*tail.z*(lateral<0.?tail.w:1.);
         }
       }
       float paint=smoothstep(.24,.54,.53*aggregate+.31*salt+.23*grit.r-.14*abs(wear));
       paint*=.69+.35*grit.r;
       float line=stripe(curb-.122,.052)*smoothstep(4.55,4.75,crossing);
       c=mix(c,vec3(1.,.702,.237),line*paint);
       c=mix(c,vec3(.897,.847,.695),stripe(curb-4.295,.05)*paint*smoothstep(4.6,5.,crossing));
       c=mix(c,vec3(.109,.087,.095),stripe(curb-4.634,.043));
       // Paint belongs to the tarmac: it wears in the wheel tracks, catches
       // the sun and stays under the shadows, including through the junction.
       if(crossing>4.7&&crossing<8.1&&curb<4.22&&p.y<64.&&p.y> -68.){
         float crossbar=stripe(crossing-6.03,.76);
         float zebra=stripe(mod(curb+.344,.688)-.344,.19)*crossbar*step(curb,3.72);
         float stop=stripe(crossing-7.46,.128)*smoothstep(.15,.29,curb);
         float strength=clamp(paint*(.89-.28*ruts)+.21*(salt-.5),.04,.94);
         c=mix(c,vec3(.839,.805,.739)*(.84+.23*grit.r)+.026*gloss,strength*max(zebra,stop));
       }
       if(abs(p.x)<4. && p.y>49. && p.y<52.){
         float wing=abs(curb-2.23);
         float paintV=50.9-p.y;
         float mark=stripe(paintV-sign(p.x)*(.5-.92*wing),.095);
         mark*=step(wing,.87)*step(abs(paintV),.74)*(1.-smoothstep(.033,.084,pixel));
         c=mix(c,vec3(1.,.746,.316)*(.82+.27*grit.r),mark*paint);
       }
       // Cast iron service covers, worn down on the raised ribs.
       vec2 drain=vec2(curb-1.22,mod(road.y+4.6,22.)-11.);
       float disk=length(drain),metal=1.-smoothstep(.34,.355+pixel,disk);
       if(metal>.0){
         vec2 knurl=drain*mat2(17.,-17.,17.,17.);
         float peak=max(sin(knurl.x*3.14),sin(knurl.y*3.14));
         float rib=step(.78,peak)*(1.-smoothstep(.013,.041,pixel));
         float rim=stripe(disk-.281,.009)+stripe(disk-.338,.011);
         c=mix(c,vec3(.127,.116,.111)+.083*grain+.103*rib-.087*rim+.009*gloss,metal)
           +vec3(.113,.089,.06)*stripe(disk-.32,.006);
       }
     }else{
       vec3 stone=mineral(concrete,p*.4);
       float wear=texture2D(concreteR,p*.4).r-.78;
       vec2 cell=p*vec2(.61,.708),id=floor(cell),q=fract(cell)-.5;
       vec2 crease=abs(q)+.0025*(stone.gb-.5);
       float joint=min(crease.x,crease.y);
       float border=1.-smoothstep(.007,.038+pixel,joint);
       float edge=1.-smoothstep(.0,.006+pixel,joint);
       float stain=smoothstep(.35,.69,.63*aggregate+.22*salt+.23*stone.r);
       c=vec3(.568,.521,.458)+.24*(stone.r-.5)+.069*hash(id)+.107*(stain-.5);
       c*=1.-.28*edge-.12*border;
       float bevel=(border-edge)*sign(crease.x<crease.y?q.x:q.y);
       c+=.091*bevel*(.38+.62*light);
       float kerb=curb-4.68+.028*(stone.r-.5);
       if(p.x> -5.&&kerb<.24){
         float paint=smoothstep(.235,.53,.43*stone.r+.27*salt+.31*aggregate);
         c=mix(c,vec3(.69,.18,.108),stripe(kerb-.086,.093)*paint*.89);
         c*=1.-.39*stripe(kerb-.191,.006);
       }
       if(apron>=0.){
         // Sawn kerb stones have a bevel, expansion joints and tyre scuffs
         // where delivery vans rub the corners on the way into the bay.
         float nick=stripe(kerb-.07,.011);
         float joint=1.-smoothstep(.002,.011+pixel,abs(fract(p.y*.882)-.5));
         float nose=1.-smoothstep(.07,.09,kerb);
         float scuff=smoothstep(.54,.71,.55*stone.r+.24*dust+.38*aggregate);
         c*=1.-.57*nose-.16*scuff-.31*joint;
         c+=vec3(.22,.194,.147)*nick*(.53+light);
         c*=1.-.39*smoothstep(5.19,5.585,p.x);
       }else c*=1.-.27*smoothstep(5.5,5.95,curb);
       float sheen=highlight(v,(stone.gb-.5)*1.3,clamp(.64+wear,.55,.74));
       c+=vec3(1.,.73,.48)*light*.026*sheen;
     }
     c*=mix(mix(vec3(.487,.597,.739),vec3(.24,.30,.44),uNight),mix(vec3(1.218,1.084,.945),vec3(.52,.60,.82),uNight),light);
     c*=1.-.19*exp(-2.1*dot(visitor-p,visitor-p));
   }else if(p.x>=71.){
     c=mix(vec3(.262,.218,.175),vec3(.722,.568,.439),.3+.47*aggregate);
   }else{
     // Two wind directions cross beneath the swell. Filter the shortest
     // wavelengths by pixel footprint so distant highlights stay put.
     vec2 b=mat2(.819,.573,-.573,.819)*p;
     vec2 swell=vec2(n(b*vec2(.541,.227)+vec2(.34,.173)*time),n(b.yx*vec2(.899,.524)-time*.28))-.5;
     vec2 chop=vec2(n(3.6*b+.37*time+2.*swell),n(2.7*p-.69*time))-.5;
     float farWave=1.-smoothstep(.084,.71,pixel);
     swell+=farWave*.46*chop;
     vec2 slope=vec2(.26,.17)*swell+.075*vec2(.6*salt+dust-.8,.5-aggregate);
     vec3 normal=normalize(vec3(slope.x,1.,slope.y));
     float fresnel=pow(1.-clamp(dot(v,normal),0.,1.),4.);
     vec2 mirrorUV=clamp(uv+swell*vec2(.049,.139)*mix(.54,1.4,v.y),vec2(.005),vec2(.995));
     vec3 reflected=pow(max(vec3(.0),texture2D(reflections,mirrorUV).rgb),vec3(.465));
     float depth=smoothstep(-21.,1.,edge+1.86*aggregate);
     c=mix(vec3(.083,.266,.341),vec3(.315,.658,.586),depth)*(.854+.246*aggregate+.16*swell.y);
     c=mix(c,reflected,.204+.531*fresnel);
     // Sun flecks have one direction, shared with the boulevard.
     float h=clamp(dot(normal,normalize(v+normalize(vec3(-.21,max(.04,uSunElev),-1.)))),0.,1.);
     c+=vec3(1.,.762,.439)*(2.26*pow(h,836.)+.36*pow(h,77.))*(1.-.72*uNight);
     vec2 local=p-wake.xy;
     if(dot(local,local)<3025.){
       vec2 axis=vec2(sin(wake.z),cos(wake.z));
       vec2 crossAxis=vec2(axis.y,-axis.x);
       float aft=dot(local,axis),span=dot(local,crossAxis);
       float hull=length(vec2(max(abs(span)-3.44,0.),max(abs(aft)-12.42,0.)));
       c*=.55+.45*smoothstep(.12,3.36,hull);
       float trail=-sign(wake.w)*aft;
       float flow=abs(wake.w),aback=max(0.,trail-9.);
       float side=abs(span+chop.x*.52+swell.x*(.64+.081*aback));
       float crest=side-3.27-.287*max(0.,trail+14.)-.63*swell.y;
       float pressure=sin(5.71*crest+time*2.94+4.*aggregate);
       float breaking=exp(-.32*abs(crest))*smoothstep(-16.,-11.,trail)*(1.-smoothstep(12.,45.,trail));
       float turbulence=n(vec2(side*2.1,trail*.748-time*2.36)+swell*1.88);
       float plume=exp(-abs(side-3.066)/(1.265+.094*aback))*smoothstep(11.,16.,trail)*(1.-smoothstep(15.,41.,trail));
       float chine=smoothstep(-16.17,-14.29,trail)*(1.-smoothstep(-13.1,-5.2,trail));
       float froth=chine*exp(-.74*abs(side-4.21-.34*(trail+14.)))*flow;
       float wash=1.79*froth+(.41+.55*flow)*(1.-smoothstep(.1,1.68,hull))+.51*breaking*pressure+1.27*plume;
       float lace=smoothstep(.19,.836,turbulence+.27*chop.y+.53*(salt-.5));
       c=mix(c,vec3(.892,.913,.886),clamp(wash*(.129+.813*lace)*(.22+.78*flow),0.,.96));
     }
     float dist=edge+1.96*swell.y+.64*aggregate;
     float wave=sin(2.3*dist+time*1.62);
     float foam=smoothstep(-2.74,.1,dist+.52*wave)*smoothstep(.3,2.5,roll);
     c=mix(c,vec3(.939,.968,.914),foam*(.267+.37*salt+.34*smoothstep(.58,.94,wave)));
   }
   vec3 mistTint=uMoodHorizon*mix(vec3(1.0106,1.1433,1.4565),vec3(1.),clamp(uNight,0.,1.));
   c=mix(c,mistTint,smoothstep(36.,220.,d)*.71);
   gl_FragColor=vec4(pow(max(c+.007*(hash(gl_FragCoord.xy)-.5),vec3(0.)),vec3(2.2)),1.);
   #include <colorspace_fragment>
 }`;

const facade=`
 varying vec2 face; varying vec3 tint; varying vec3 pos; varying float west;
 uniform float uNight;
 uniform vec3 uMoodSky,uMoodHorizon;
 void main(){
   vec3 base=pow(tint,vec3(.4545))*(1.75-west)*mix(vec3(1.),uMoodSky,.68);
   float distanceToLens=distance(pos,cameraPosition);
   vec2 p=face*vec2(.69,.324);
   float h=hash(floor(p)),row=hash(vec2(floor(p.y),9.));
   vec2 f=fract(p);float aperture=step(.18,f.y)*step(f.y,.827)*step(.08,f.x)*step(f.x,.866)*step(west,1.42);
   vec3 pane=mix(vec3(.162,.232,.285),vec3(.547,.633,.656),.55*h+.2*row+.12*west)*mix(vec3(1.),uMoodSky,.65);
   pane=mix(pane,mix(vec3(1.,.628,.332),vec3(1.15,.68,.32),uNight),step(.791-.24*uNight,h)*(.65+.75*uNight));
   pane*=.66+.31*step(f.y,.76)+.06*step(.57,f.x);
   // Real window recesses at street level. The view into a room moves
   // behind the frame as a driver passes. Fade before blinds start to alias.
   float detail=1.-smoothstep(28.,73.,distanceToLens);
   if(detail>.001){
     vec3 look=normalize(pos-cameraPosition);
     bool side=abs(abs(west-.87)-.13)<.02;
     float glancing=1.-abs(side?look.x:look.z);
     vec2 inside=f+vec2(side?look.z:look.x,look.y*.62)*(.22+.28*h);
     float opening=step(.013,inside.x)*step(inside.x,.932)*step(.084,inside.y)*step(inside.y,.885);
     float lintel=1.-smoothstep(.71,.829,f.y);
     float rail=smoothstep(.009,.029,abs(f.x-.483));
     float blind=1.-smoothstep(.0,.052,inside.y-(.24+h*.88));
     float slat=smoothstep(.1,.42,fract(inside.y*13.))*.34;
     float neon=step(.84-.22*uNight,h)*smoothstep(.72,.743,inside.y)*(1.-smoothstep(.778,.83,inside.y));
     vec3 interior=pane*(.24+.52*opening)*(.77+.23*lintel);
     interior+=vec3(1.,.618,.247)*neon*opening*(1.+.65*uNight);
     interior=mix(vec3(.43,.367,.301)*(.68+slat)*mix(vec3(1.),uMoodSky,.55),interior,blind);
     vec3 reflected=mix(mix(vec3(.986,.684,.493),uMoodHorizon,clamp(uNight*1.1,0.,1.)),vec3(.314,.481,.657)*uMoodSky,smoothstep(-.02,.5,look.y));
     float rim=smoothstep(.017,.04,min(min(f.x-.08,.866-f.x),min(f.y-.18,.827-f.y)));
     pane=mix(pane,mix(vec3(.143,.118,.11),mix(interior,reflected,.098+.68*pow(glancing,3.)),rim*rail),detail);
     float sill=1.-smoothstep(.004,.033,abs(f.y-.167));
     base*=1.+detail*(.154*sill-.173*(1.-smoothstep(.0,.127,.166-f.y))*step(f.y,.156)+.082*(n(face*1.7)-.46));
   }
   base=mix(base,pane,aperture);
   base*=.85+.134*step(f.y,.927)+.041*n(face*6.);
   float hazeMix=clamp(uNight*1.2,0.,1.);
   vec3 haze=mix(mix(vec3(.982,.663,.476),uMoodHorizon,hazeMix),mix(vec3(.708,.643,.587),uMoodHorizon*.85,hazeMix),smoothstep(.0,48.,pos.y));
   base=mix(base,haze,1.-exp(-.000079*distanceToLens*distanceToLens));
   gl_FragColor=vec4(pow(max(base,vec3(.0)),vec3(2.2)),1.);
   #include <colorspace_fragment>
 }`;

const moodPresets={
 default:{uSunElev:.205,uMoodSky:[1,1,1],uMoodHorizon:[.94,.628,.414],uNight:0,key:[0xffcd92,6.25],fill:[0x82abf9,.48],skyLight:[0xb8cff5,0xb57759,1.23],fog:[0xb6a698,.0054]},
 golden:{uSunElev:.09,uMoodSky:[.88,.8,.92],uMoodHorizon:[1.02,.56,.3],uNight:.25,key:[0xff9b52,5.6],fill:[0x7a8ee0,.62],skyLight:[0x8ea9e6,0xd17e52,1.18],fog:[0xd48e66,.0061]},
 blue:{uSunElev:-.02,uMoodSky:[.36,.44,.78],uMoodHorizon:[.66,.42,.46],uNight:.72,key:[0x6f96dc,1.75],fill:[0xff8b52,1.05],skyLight:[0x4b6cb0,0x6b4d63,.98],fog:[0x3b486e,.0066]},
 night:{uSunElev:-.16,uMoodSky:[.12,.16,.34],uMoodHorizon:[.15,.2,.34],uNight:1,key:[0x7ea2dc,1.15],fill:[0x4db5ff,1.15],skyLight:[0x2a3f72,0x3e2d45,.76],fog:[0x19223b,.0074]}
};

// The shadow map is baked once. A whole avenue of feathery palm crowns
// costs four instanced draws and a single lookup on the pavement.
export function coast(T,scene,cutaway){
 const {PI}=Math;
 let seed=4285;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const gloss={};
 const coverage=scene.userData.touchAuto||scene.userData.lowPower?1024:2048;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=coverage;
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,coverage,coverage);
 ctx.scale(coverage/132,coverage/156);ctx.translate(55,84);
 ctx.fillStyle='#29ffff';ctx.strokeStyle='#141414';
 for(const x of [5.48,35.48])for(const z of [-53.54,-13.54,26.46]){
   ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+19.26,z);ctx.lineTo(x+23.8,z+15);
   ctx.lineTo(x+23.8,z+40);ctx.lineTo(x+4.8,z+40);ctx.lineTo(x,z+27);ctx.fill()
 }
 // The long shadows fall towards the public lot in the evening.
 for(const [x,z] of [[-29,45],[-30,-39]]){
   ctx.fillRect(x-2,z-1.88,4.45,3.81);
   ctx.beginPath();ctx.moveTo(x-2,z);ctx.lineTo(x+2,z);
   ctx.lineTo(x+4.33,z+10);ctx.lineTo(x+.6,z+10);ctx.fill()
 }
 for(const [,x,z] of cabanas){
   ctx.beginPath();ctx.ellipse(x+1.15,z+4.8,1.06,1.43,0,0,2*PI);ctx.fill()
 }
 const trees=[];
 for(const x of [-6.36,5.09,24.89,35.11,54.87,65.16]){
   for(const z of [-69,-50,-39,-28,-11,1,12,29,40,51]){
     if(x===5.09&&z>-12&&z<13||x===-6.36&&z===12)continue;
     // Keep the trunk clear of Café Leo's fire stairs and canopy.
     const at=x===5.09&&z===-50?-54.39:z;
     // Set the two hotel palms in the planting strip behind the walking line.
     const tree=[x===5.09&&(z===-39||z===-28)?5.32:x,at+(rand()-.5)*1.3,10+rand()*6];
     // Shop awnings fill the South Beach pavement.
     if(x!==5.09||z<0)trees.push(tree)
   }
 }
 for(const z of [-42,-33,34,43,51])trees.push([z<0?-14:-22.3,z,8+rand()*5]);
 for(const side of [-1,1])for(const x of [7,12.5,18,23,36,43,49,54,66])trees.push([x,side*72.2,10+rand()*8]);
 for(const x of [-38,-30,-23,-19,-14,-7,4,16,19,26,29,42,55,60,76])trees.push([x,-112-rand()*5,8+rand()*7]);
 const pools=streetWater();
 const wake=new T.Vector4(-41.57,-62.5,0,0);
 const motionTime={value:0},tail=new T.Vector4(0,1,0,0);
 avenuePalms(T,scene,trees,ctx,cutaway,rand,motionTime);
 // Red stores all shadows. Green stores the palm silhouettes only.
 const shade=new T.CanvasTexture(canvas);shade.format=T.RGFormat;shade.flipY=false;shade.anisotropy=4;
 // Both the sea reflection and the main view share one shadow pass. The
 // light follows the player in whole shadow texels to keep edges stable.
 const sun=new T.Vector3(-.21,.205,-1).normalize(),size=scene.userData.lowPower?768:scene.userData.touchAuto?1024:1536;
 const right=new T.Vector3(sun.z,0,-sun.x).normalize();
 const up=new T.Vector3().crossVectors(sun,right),anchor=new T.Vector3();
 const dock=new Set();
 const mood={
   uSunElev:{value:.205},
   uMoodSky:{value:new T.Vector3(1,1,1)},
   uMoodHorizon:{value:new T.Vector3(.94,.628,.414)},
   uNight:{value:0}
 };
 let key,fillLight,skyLight,streetFog,shadowTime=-1,lastShadowX=1e9,lastShadowZ=1e9;
 function setVec3(target,v){
   if(Array.isArray(v))target.set(v[0],v[1],v[2]);
   else if(v&&typeof v==='object'){
     if('x' in v)target.set(v.x,v.y,v.z);
     else if('r' in v)target.set(v.r,v.g,v.b)
   }
 }
 function applyMood(preset,indoors=false){
   if(indoors)return;
   const id=typeof preset==='string'?preset:preset?.mode??preset?.id??'default';
   const base=moodPresets[id]||moodPresets.default;
   const obj=preset&&typeof preset==='object'?preset:null;
   mood.uSunElev.value=obj?.uSunElev??obj?.sunElev??base.uSunElev;
   mood.uNight.value=obj?.uNight??obj?.night??base.uNight;
   setVec3(mood.uMoodSky.value,obj?.uMoodSky??obj?.moodSky??base.uMoodSky);
   setVec3(mood.uMoodHorizon.value,obj?.uMoodHorizon??obj?.moodHorizon??base.uMoodHorizon);
   if(key){
     const k=obj?.key;
     const kc=obj?.keyColor??(Array.isArray(k)?k[0]:k?.color)??base.key[0];
     const ki=obj?.keyIntensity??(Array.isArray(k)?k[1]:k?.intensity)??base.key[1];
     key.color.set(kc);key.intensity=ki
   }
   if(fillLight){
     const f=obj?.fill;
     const fc=obj?.fillColor??(Array.isArray(f)?f[0]:f?.color)??base.fill[0];
     const fi=obj?.fillIntensity??(Array.isArray(f)?f[1]:f?.intensity)??base.fill[1];
     fillLight.color.set(fc);fillLight.intensity=fi
   }
   if(skyLight){
     const s=obj?.skyLight??obj?.hemi;
     const sc=obj?.skyColor??(Array.isArray(s)?s[0]:s?.color??s?.sky)??base.skyLight[0];
     const gc=obj?.groundColor??(Array.isArray(s)?s[1]:s?.groundColor??s?.ground)??base.skyLight[1];
     const si=obj?.skyIntensity??(Array.isArray(s)?s[2]:s?.intensity)??base.skyLight[2];
     skyLight.color.set(sc);skyLight.groundColor.set(gc);skyLight.intensity=si
   }
   if(streetFog){
     const fg=obj?.fog;
     const fc=obj?.fogColor??(Array.isArray(fg)?fg[0]:fg?.color)??base.fog[0];
     const fd=obj?.fogDensity??(Array.isArray(fg)?fg[1]:fg?.density)??base.fog[1];
     streetFog.color.set(fc);streetFog.density=fd
   }
 }
 function track(p,t=0){
   if(p.x< -11&&dock.size){
     dock.forEach(load=>load());
     dock.clear()
   }
   if(!key)return;
   const snap=(x,range)=>Math.round(x*size/range)*range/size;
   anchor.set(p.x,0,p.z);
   key.target.position.copy(anchor);
   for(const [axis,width] of [[right,52],[up,32]]){
     const u=axis.dot(anchor);
     key.target.position.addScaledVector(axis,snap(u,width)-u)
   }
   key.position.copy(key.target.position).addScaledVector(sun,113);
   const paced=scene.userData.touchAuto||scene.userData.lowPower;
   const moved=Math.hypot(p.x-lastShadowX,p.z-lastShadowZ);
   const period=scene.userData.lowPower?1/10:1/15;
   if(!paced||shadowTime<0||moved>.65||t-shadowTime>=period||t<shadowTime){
     key.shadow.needsUpdate=true;shadowTime=t;lastShadowX=p.x;lastShadowZ=p.z;
     scene.userData.shadowUpdated=true
   }else scene.userData.shadowUpdated=false
 }
 function setup(source,fill,ground){
   key=source;fillLight=fill;key.castShadow=true;scene.add(key.target);
   key.color.setHex(0xffcd92);key.intensity=6.25;
   fill.color.setHex(0x82abf9);fill.position.set(31,34,18);fill.intensity=.48;
   skyLight=scene.children.find(o=>o.isHemisphereLight);
   skyLight.color.setHex(0xb8cff5);skyLight.groundColor.setHex(0xb57759);skyLight.intensity=1.23;
   streetFog=scene.fog;
   streetFog.color.setHex(0xb6a698);streetFog.density=.0054;boulevard(T,scene,cutaway,gloss);
   const shadow=key.shadow;shadow.autoUpdate=false;shadow.mapSize.set(size,size);
   Object.assign(shadow.camera,{left:-26,right:26,top:16,bottom:-16,near:1,far:177});
   shadow.camera.updateProjectionMatrix();shadow.bias=-.000134;shadow.normalBias=.022;
   track({x:0,z:12});
   pave(T,ground);
   ground.receiveShadow=true;const m=ground.material;m.lights=true;
   for(const [key,src] of Object.entries({pavement:asphaltMap,pavementR:asphaltFinish,concrete:concreteMap,concreteR:concreteFinish})){
     const tex=streetPlate(T,src);
     tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=scene.userData.lowPower?4:8;
     m.uniforms[key]={value:tex}
   }
   streetLamps(T,gloss,oceanLight,.4,26.25,1.28,-8.6,2.56);
   Object.assign(m.uniforms,gloss,pools.uniforms);
   m.uniforms.reflectionVP={value:new T.Matrix4()};
   m.uniforms.wake={value:wake};m.uniforms.tail={value:tail};
   Object.assign(m.uniforms,T.UniformsUtils.clone(T.UniformsLib.lights));
   m.vertexShader=`
     #include <common>
     #include <shadowmap_pars_vertex>
     uniform mat4 reflectionVP;
     varying vec3 wp;varying vec4 clip;varying float apron;
     void main(){
       vec3 transformedNormal=normalMatrix*normal;
       vec4 worldPosition=modelMatrix*vec4(position,1.);
       #include <shadowmap_vertex>
       apron=uv.y>1.5?uv.x:-1.;
       wp=worldPosition.xyz;clip=reflectionVP*worldPosition;
       gl_Position=projectionMatrix*viewMatrix*worldPosition;
     }`
 }
 const clouds=streetPlate(T,cloudPlate);
 function surface(material,kind){return finish(T,scene,material,kind,gloss,dock)}
 return {sky,clouds,tail,wake,pools,gloss,surface,motionTime,asphalt,facade,shade,setup,track,trees,mood,applyMood}
}

// Crossarms and sagging spans share one draw along all three avenues.
function boulevard(T,scene,cutaway,gloss){
 const pieces=[],o=new T.Object3D(),col=new T.Color();
 const add=(x,y,z,w,h,d,c,az=0,roll=0)=>{
   o.position.set(x,y,z);o.rotation.set(0,az,roll,'YXZ');o.scale.set(w,h,d);o.updateMatrix();
   pieces.push([o.matrix.clone(),c])
 };
 headland(T,scene);
 const steel=0x333335;
 const poles=new T.InstancedMesh(model(T,'pole'),poleFinish(T,gloss,cutaway),21),matrix=new T.Matrix4();
 poles.castShadow=poles.receiveShadow=true;scene.add(poles);
 let count=0;
 const cable=(ax,ay,az,bx,by,bz,sag,width)=>{
   const n=11,dx=(bx-ax)/n,dz=(bz-az)/n;
   let y=ay;
   for(let j=0;j<n;j++){
     const t=(j+1)/n,v=ay+t*(by-ay)-4*t*(1-t)*sag;
     add(ax+dx*(j+.5),(y+v)*.5,az+dz*(j+.5),Math.hypot(dx,dz,v-y)+.007,width,width,steel,Math.atan2(-dz,dx),Math.atan2(v-y,Math.hypot(dx,dz)));
     y=v
   }
 };
 for(const x of [-5.31,24.83,54.66]){
   for(let i=0;i<=6;i++){
     const z=52-i*18;
     poles.setMatrixAt(count++,matrix.makeTranslation(x,0,z));
     add(x,7.94,z,1.36,.11,.103,steel);
     for(const s of [-1,1]){
       const u=x+s*.52;
       add(u,8.066,z,.11,.19,.113,steel);
       if(i)cable(u,8.14,z,u,8.14,z+18,.33,.021)
     }
     if(i%2&&x<40)cable(x,7.57,z,x+14,7.19,z+6,.62,.032)
   }
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),pieces.length);
 mesh.material.onBeforeCompile=cutaway;
 pieces.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col.set(c))});scene.add(mesh)
}
