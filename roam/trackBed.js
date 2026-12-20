// The high byte becomes tint.w in civic.js. Each finish shares the same
// two pavement scans and the same street light as the rest of the block.
export const head=0x27000000,bed=0x28000000,edgeStone=0x29000000,paint=0x2a000000,
 handrail=0x2b000000,tactile=0x2c000000,post=0x2d000000;
import {railLength} from './tramLine.js';

// Polished crown against a recessed flange groove. The narrow keeper
// inside the track stops the concrete crumbling under the wheel flange.
export function rail(m,x,side,a,b,y){
 const profile=[[-.108,.021],[-.108,.034],[-.103,.042],[-.067,.045],
   [-.058,.035],[-.055,.019],[-.015,.019],[-.011,.041],
   [-.003,.051],[.009,.054],[.055,.054],[.071,.051],[.08,.042],[.081,.021]];
 const rail=head+0x927f70;
 for(let i=1;i<profile.length;i++){
   const [u,h]=profile[i-1],[v,k]=profile[i];
   const l=x+u*side,r=x+v*side,from=side>0?b:a,to=side>0?a:b;
   m.face([l,y+h,from],[r,y+k,from],[r,y+k,to],[l,y+h,to],
     i===6?0x26201e:i===10||i===9||i===11?head+0xc1c1bc:rail)
 }
}

export const trackFinish=`
     if(tint.w>38.5&&tint.w<46.5){
       vec2 p=point.xz;
       float len=length(vViewPosition);
       float nearView=1.-smoothstep(19.,56.,len);
       float aa=max(fwidth(p.x),fwidth(p.y));
       float occlusion=clamp(dot(reflectedLight.directDiffuse,vec3(.51)),0.,1.)*direct;
       vec3 aggregate=texture2D(roadMap,p*.43).rgb;
       vec3 stone=texture2D(tileMap,p*vec2(.344,.222)).rgb;
       vec2 off=vec2(abs(p.x)-1.654,p.y);
       float wheel=abs(abs(off.x)-.7175);
       float fillet=abs(fract(p.y/${railLength}+.5)-.5)*${railLength};
       if(tint.w>45.5){
         vec2 q=abs(tint.xy);
         float radius=length(q),rim=max(q.x,q.y);
         vec2 cell=abs(fract(q*14.)-.5);
         vec2 sep=abs(q-.944);
         float slot=length(max(vec2(cell.x-.167,cell.y-.048),vec2(0.)));
         float cut=1.-smoothstep(.165,.251,slot);
         float inner=smoothstep(.545,.577,radius)*step(rim,.915)*step(.024,min(q.x,q.y));
         float shade=mix(.742,.961,smoothstep(.56,.95,radius));
         float dots=1.-smoothstep(.014,.027,length(q-.936));
         float frame=1.-smoothstep(.002,.023,min(min(sep.x,sep.y),abs(radius-.571)));
         vec3 iron=vec3(.083,.08,.076)*(.71+.769*aggregate.r);
         iron+=vec3(.096,.071,.04)*(dots+.62*frame);
         float relief=mix(cut,.65,smoothstep(.014,.084,aa))*inner;
         vec3 soil=vec3(.055,.032,.021)*(.11+.97*stone.r);
         outgoingLight=mix(soil,iron,smoothstep(.521,.536,radius))*surface*(1.-.811*relief)*shade;
         outgoingLight+=air(r)*edge*(.021+.021*frame)*(1.-relief);
       }else if(tint.w<39.5){
         // The crown takes a mirror polish. The keeper and the outer
         // walls stay oxidised. Long score marks run along the steel.
         vec2 axial=abs(n.z)>.3?point.xy:vec2(p.x,p.y);
         float scuff=texture2D(roadMap,axial*vec2(6.41,.19)).r;
         float burn=smoothstep(.4,.507,tint.r)*smoothstep(.76,.99,n.y);
         float polish=mix(.19,.89,burn);
         vec3 facet=normalize(n+vec3(.036*(scuff-.5),0.,.009*(stone.r-.5)));
         vec3 flash=reflect(d,facet);
         float seam=1.-smoothstep(.005,.009+aa*.38,fillet);
         float split=1.-smoothstep(.023,.22,aa);
         vec3 sheen=mix(air(flash),streetView(point,flash,1.03+(1.-polish)*2.72),streetReady*.75);
         vec3 rust=vec3(.29,.148,.074)*surface*(.6+aggregate.r);
         vec3 steel=mix(rust,.041*surface+sheen*.66,polish);
         vec3 bulb=vec3(1.,.734,.49)*pow(max(dot(flash,normalize(west)),0.),371.)*occlusion;
         outgoingLight=(steel+bulb*(1.+polish*6.))*(.769+.58*scuff)*(1.-.891*seam*split);
       }else if(tint.w<40.5){
         // Poured in sections with longitudinal tar seals and drainage
         // slots. Wheel grime radiates from the rails, rust runs outwards.
         float gravel=stone.r*.51+aggregate.r*.49;
         vec2 grade=vec2(abs(p.x),p.y);
         float fines=texture2D(tileMap,grade*vec2(.21,.057)).r;
         float wear=1.-smoothstep(.071,.253+.241*fines,wheel);
         float run=1.-smoothstep(.11,.39,wheel+gravel*.17-.069);
         float join=abs(fract(p.y/${railLength/4}+.5)-.5)*${railLength/4};
         float centre=min(abs(p.x),abs(abs(p.x)-3.276));
         float gap=1.-smoothstep(.004,.011+.64*aa,min(join+.009*(gravel-.49),centre-.021));
         float seal=1.-smoothstep(.095,.131+aa*.3,wheel+.022*(aggregate.r-.41));
         float crack=1.-smoothstep(.018,.127,aa);
         float slab=fract(dot(floor(vec2(p.y/${railLength/4},step(0.,p.x))),vec2(.7571,.3425)));
         vec3 mixRock=vec3(.226,.215,.197)*(.491+gravel*.74+.42*fines)*(.88+.14*slab);
         mixRock=mix(mixRock,vec3(.125,.079,.057)*(.64+gravel),run*(.25+.55*fines));
         mixRock*=1.-wear*(.17+.22*gravel);
         mixRock*=1.-.53*crack*gap;
         mixRock=mix(mixRock,vec3(.043,.036,.035)*(.63+.91*gravel),seal*nearView);
         vec2 grid=vec2(abs(abs(p.x)-2.938),fillet);
         float drain=1.-smoothstep(.097,.108+.5*aa,max(grid.x,.41*grid.y));
         float slot=step(.54,fract(p.y*31.))*step(grid.x,.076)*step(grid.y,.201);
         mixRock=mix(mixRock,vec3(.092,.073,.057)*(.31+gravel)*mix(1.,.114,slot),drain*crack);
         vec3 facet=normalize(n+vec3(stone.g-.5,0.,stone.b-.5)*(.26+nearView*.89));
         vec3 shine=reflect(d,facet);
         float sheen=pow(1.-clamp(dot(-d,facet),0.,1.),4.);
         outgoingLight=mixRock*surface*(1.+.55*dot(facet-n,normalize(west))*nearView)+air(shine)*sheen*.047;
         // Rain collects against the seal, below the wheel flange.
         float wet=(1.-seal)*run*smoothstep(.52,.69,fines+.29*(aggregate.r-.47))*nearView;
         outgoingLight=mix(outgoingLight,outgoingLight*.62+streetView(point,shine,2.7)*streetReady*.24,wet);
         puddle=wet*.23;
       }else if(tint.w<41.5){
         vec2 q=abs(n.x)>.4?point.zy:abs(n.z)>.4?point.xy:p;
         vec3 chip=texture2D(tileMap,q*.894).rgb;
         float joint=abs(fract((p.y+.94*p.x)/1.176+.5)-.5)*1.176;
         if(abs(p.x)<11.&&p.y> -1056.)joint=abs(fract(p.y/1.162+.5)-.5)*1.162;
         float cut=(1.-smoothstep(.003,.007+aa,joint))*(1.-smoothstep(.013,.16,aa));
         float tone=fract(dot(floor(p/1.162),vec2(.151,.621)));
         vec3 basalt=vec3(.137,.144,.153)*(.703+.88*chip.r+.38*(tone-.5))*(1.-.6*cut);
         outgoingLight=basalt*surface*(.74+.45*n.y+.292*(chip.g-chip.b))+.064*air(r)*edge;
       }else if(tint.w<42.5){
         float grit=texture2D(roadMap,p*1.31).r;
         float chip=smoothstep(.44,.663,aggregate.r*.66+grit*.53+.18*stone.r);
         float pigment=mix(.21+.79*chip,.844,1.-nearView);
         vec3 tar=vec3(.082,.072,.061)*surface;
         outgoingLight=mix(tar,outgoingLight,pigment)*(.64+.76*grit)+air(r)*.039*edge;
       }else if(tint.w<43.5||tint.w>44.5){
         float enamel=step(44.5,tint.w);
         float risk=texture2D(roadMap,(point.zy+point.x*.23)*.653).r;
         float foot=1.-smoothstep(.1,.539,point.y-(p.y>0.&&p.x< -80.&&point.y<10.5?2.56:10.5)+.145*risk);
         vec3 steel=mix(air(r),streetView(point,r,1.47+enamel*1.28),streetReady*nearView*step(p.y,0.));
         vec3 light=steel*(.068+.164*edge)+vec3(1.,.701,.423)*sparkle*occlusion*1.53;
         outgoingLight=outgoingLight*(.66+.31*enamel)+light*(1.-.52*enamel);
         outgoingLight*=.92+.17*risk-.351*foot;
       }else{
         vec2 dotUV=fract(p/.049)-.5;
         float stud=1.-smoothstep(.148,.302,length(dotUV));
         float crown=dot(dotUV,vec2(.733,-.21))*4.01;
         float sharp=1.-smoothstep(.013,.063,aa);
         outgoingLight*=.736+.5*stone.r+.577*crown*stud*sharp;
         outgoingLight+=.019+.118*edge+.04*stud*sharp;
       }
     }
`;
