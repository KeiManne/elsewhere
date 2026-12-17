import {spectacles} from './housePortrait.js';
import {fibres,weave} from './fibres.js';
// Extend each portrait over the temples, ears and hair. Work in the
// measured coordinates of each tile and stay inside its upper edge.
const {abs,cos,sin,PI,min,max}=Math;
const clamp=t=>min(1,max(0,t));
// A head may also supply a UV projection after the edge list. Keep
// that callback separate from the optional tint of a background actor.
const cut=(style,colour,rows)=>(T,at,index,uv,dye,p,edges)=>hair(style,T,at,index,uv,dye,p,edges,colour,rows);
export const pinned=cut('pinned',0xc37d54);
export const combBack=cut('comb',0xb78370),crewCut=cut('crop',0xd09978),waves=cut('grey',0xb17c65);
// Guests share the same temple and nape shape with a coarser silhouette.
// Their ears use the local complexion. No portrait-specific pixel offsets.
export function guestHair(style,colour,rows){
 const wave=style==='wave'||style==='brushed'||style==='bob';
 return cut(wave?'grey':'crop',colour,rows)
}
function hair(style,T,at,index,uv,dye,p,edges,colour,tiles){
 const pinned=style==='pinned',short=style==='crop'||pinned,grey=style==='grey';
 const black=new T.Color(dye),skin=new T.Color(colour),shade=new T.Color();
 const x0=(uv[2*454]+uv[2*234])/2;
 const sx=(uv[2*454]-uv[2*234])/.206,sy=(uv[2*10+1]-uv[2*152+1])/.211;
 const lower=uv[2*152+1];
 function add(x,y,z,shade,xMap,yMap,opacity){
   const k=at(x,y,z,shade,10,0,0,0,0,opacity);
   uv[2*k]=x0-xMap*sx;uv[2*k+1]=lower+(yMap+.012)*sy;
   return k
 }
 const n=tiles?48:style==='comb'?128:80;
 // A cropped headshot can have as little as a millimetre above the
 // measured hairline. Keep every mip sample within this person's tile.
 const border=tiles?((Math.ceil(lower*tiles)-.035)/tiles-lower)/sy-.012:1;
 // A complete section at the hairline, then progressively swept back
 // towards the nape. Width, brow, temple, nape, front and back in mm.
 const sections=short?[
   [95,193,96,41,95,87],[104,204,109,53,107,115],[108,214,136,68,111,136],
   [110,221,156,92,110,144],[109,228,176,122,103,146],[103,236,198,164,93,141],
   [92,241,214,199,77,126],[72,245,229,224,61,103],[47,248,242,239,37,76],
   [24,249,248,247,11,55],[0,249,249,249,-23,23]
 ]:[
   [95,194,96,41,95,87],[108,207,115,56,117,114],[111,219,139,74,120,135],
   [115,229,159,96,121,139],[119,248,182,119,120,148],[119,263,201,144,109,146],
   [114,274,221,174,92,141],[103,281,246,204,66,132],
   [79,284,267,234,39,105],[49,285,279,266,9,78],[22,283,283,279,-18,54],[0,284,284,284,-38,38]
 ];
 for(const [r,[w,brow,temple,nape,front,back]] of sections.entries()){
   const v=r/(sections.length-1);
   for(let j=0;j<=n;j++){
     const a=(j*2/n-1)*PI,c=cos(a),s=sin(a),fore=max(0,c);
     const wave=(short?.24:grey?2.62:1)*sin(v*PI)*(.94*sin(14*a-1.8*v)+1.32*cos(26*a-3.71*v)+.58*sin(47*a+v));
     const x=-(w+wave)*s+fore*v*(1-v)*(short?1:17);
     const y=temple+(c>0?brow-temple:nape-temple)*c*c+wave+(short?.8:grey?-10:5)*sin(2*a+.3)*sin(v*PI);
     const z=(back-front)*.5-((back+front)*.5+wave)*c+(short?fore*12:0);
     const u=(j/n-.5)*32+edges.length,left=Math.floor(u),mix=u-left;
     const along=k=>p[3*edges[left%edges.length]+k]*(1-mix)+p[3*edges[(left+1)%edges.length]+k]*mix;
     const weight=clamp(c*3.62)*([1,.89,.68,.39,.11][r]||0);
     const px=x*.001*(1-weight)+along(0)*weight;
     const py=y*.001*(1-weight)+(along(1)+.009*r)*weight;
     const pz=z*.001*(1-weight)+(along(2)-.0022*r)*weight;
     const crown=clamp((py-.227)*20),side=clamp((.39-c)*2.1);
     const taper=grey?.24*clamp((py-.159)*17)*clamp((abs(px)-.056)*19):0;
     const mx=px*(1-taper)*(1-(grey?.6:short?.42:.125)*crown)*(1-.61*side);
     const my=(py-(grey?.049:short?.003:.015)*crown**2)*(1-side)
       +((grey?.231:short?.235:.255)+.003*sin(a*13+v*3))*side;
     const limit=tiles?border:pinned?.243:grey?.223+.015*clamp((.09-abs(mx))*20):.263;
     const roots=clamp((py-(pinned?.193:.201))*38+side*(pinned?6.86:5.62));
     shade.copy(skin).lerp(black,roots);
     const k=add(px,py,pz,shade,mx,min(limit,my),1-(pinned?.81:.63)*side);
     if(tiles&&roots===1){
       const streak=.84+.21*cos(21*a-v)+.119*sin(33*a-4*v);
       // Let the hair tint supply the back of a cropped head.
       uv[2*k]=x0-mx*sx*streak
     }
     if(j&&r)index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
   }
 }
 for(const side of [-1,1]){
   // Roll the outer rim back into the temple. Stay within the narrow
   // patch of photographed skin so the white border doesn't wrap round.
   const m=tiles?15:36,rim=new T.Color(),fold=new T.Color(.46,.117,.061);
   // Extend the portrait's photographed ear into a fluted rim.
   const [hi,lo,left,right]=pinned?[133,181,51,268]:short?[135,199,49,267]:grey?[144,210,45,271]:[136,204,51,274];
   const helix=[[0,.002,.37],[.26,.003,.54],[.42,.006,.86],[.54,.007,.91],
     [.72,.005,.7],[.79,.008,.96],[.87,.009,1.13],[.97,.006,.98],
     [1,.002,.85],[.95,-.003,.65],[.61,-.01,.51],[0,-.015,.44]];
   for(const [row,[radius,out,tone]] of helix.entries()){
     for(let j=0;j<=m;j++){
       const a=j*2*PI/m,dx=cos(a)*radius,dy=sin(a)*radius;
       const u=.5-.5*dy,lobe=clamp((-dy-.31)*1.81),root=clamp(-dx*1.9);
       const sidewall=.021+.006*dy+.002*cos(dy*6);
       const x=.104+.009*dx+.002*dy+out+lobe*(.004-.34*out)-.006*root;
       // Tuck the opening into the temple. The upper fork rolls away
       // from the ear canal and the lower lobe flattens into the jaw.
       const z=.008+sidewall*dx+.012*dy-.48*out+.006*clamp(-dx*2-.4)*cos(6*dy);
       rim.copy(skin).lerp(fold,.32).multiplyScalar(tone*(1-lobe)+lobe);
       const k=at(x*side,.103+.039*dy,z,rim,10,0,0,0,0,tiles?0:(pinned?.46:.78)*(1-.76*clamp((row-7)*.31)));
       const px=(side>0?left:right)+side*((grey?14:16)*u-(grey?4.6:6.7)*dx);
       uv[2*k]=(Math.floor(x0*4)+px/313.5)/4;
       const rows=pinned?2:4;
       uv[2*k+1]=(Math.ceil(lower*rows)-(hi+u*(lo-hi))/313.5)/rows;
       if(j&&row){
         const h=k-m-1;
         if(side>0)index.push(h-1,h,k,h-1,k,k-1);
         else index.push(h-1,k,h,h-1,k-1,k)
       }
     }
   }
 }
}


// A folded shirt front, spread collar and pinched tie knot share the
// curve of the chest. Each strip runs from the centre seam outwards.
export function waistcoat(T,body,{p,c,index},{cut,cord,oval,box},jacket=false){
 const ink=jacket?0x222837:0x252630,edge=0x454149,lapel=jacket?0x283145:0x33313a;
 const linen=jacket?0xadb6be:0xd7d4c7,red=jacket?0x865131:0x61212a;
 const chest=[[.655,.061],[.634,.079],[.614,.106],[.583,.122],[.538,.132],[.504,.146],[.468,.163],[.417,.174],[.369,.167],[.321,.149],[.275,.137],[.19,.134],[.09,.146],[.04,.149]];
 function depth(x,y){
   let i=1;
   while(i<chest.length-1&&y<chest[i][0])i++;
   const [ya,za]=chest[i-1],[yb,zb]=chest[i];
   return -za-(zb-za)*clamp((ya-y)/(ya-yb))+1.31*x*x
 }
 const dye=new T.Color();
 // Roll the edges into the cloth. The last column is the turn of
 // the outer edge, useful where one piece overlaps the next.
 function panel(side,tint,rows,relief=0,shirt=false){
   const n=12;
   for(let i=0;i<rows.length;i++)for(let j=0;j<=n;j++){
     const [h,a,b,pad,roll=0,tone=1,turn=0]=rows[i],u=j/n,k=p.length/3;
     const x=(a+(b-a)*u)*side,y=h+roll*u;
     const pinch=sin(PI*u),fold=relief*pinch+.0012*sin(PI*u*2.1)*sin(y*29.2);
     p.push(x,y,depth(x,y)-pad-turn*u-fold);
     dye.set(tint).multiplyScalar(tone*(.76+.225*pinch+.05*sin(u*PI*2.1)));
     if(shirt){
       const across=abs(x),top=clamp((y-.545)*20);
       const behindTie=clamp((.034-across)*48);
       const shade=clamp((across-.019-.2*abs(y-.46))/.069);
       dye.multiplyScalar(1-.44*behindTie-.37*top-.29*shade)
     }
     c.push(dye.r,dye.g,dye.b);
     if(j&&i){
       const l=k-n-1;
       if(side>0)index.push(l-1,l,k,l-1,k,k-1);
       else index.push(l-1,k,l,l-1,k-1,k)
     }
   }
 }
 // Band wraps all the way around the neck. The two collar leaves
 // break at slightly different heights where the tie pulls them in.
 cut(body,linen,[[.641,.046,.05,0,0,0x483731],[.646,.057,.067,0,0,0x796451],[.646,.063,.071,0,0,0xa99785],[.644,.069,.074],[.639,.071,.078],[.623,.079,.09],[.609,.087,.098],[.59,.087,.091]],.002,44);
 for(const s of [-1,1]){
   // The waistcoat runs over the shoulder and over the top of the sleeve.
   // A folded, slightly darker edge follows the curve to the armhole.
   const shoulder=[
     [.481,.102,.074,.173,.034,.032],[.559,.106,.07,.163,.03,.011],
     [.595,.074,.071,.154,.023,.002],[.614,.036,.067,.152,.015,.001],
     [.618,-.014,.066,.153,.016,.001],[.614,-.051,.07,.154,.019,.006],
     [.592,-.087,.074,.153,.018,.003],[.568,-.107,.083,.156,.016,.005],
     [.538,-.127,.091,.16,.009,.013],[.48,-.149,.111,.17,.008,.022],
     [.438,-.15,.115,.182,.008,.031],[.385,-.136,.081,.19,.011,.05],
     [.355,-.105,.074,.198,.013,.061]
   ];
   const piping=[];
   for(const [i,[h,z,a,b,drop,sweep]] of shoulder.entries()){
     const n=18;
     for(let j=0;j<=n;j++){
       const u=j/n,k=p.length/3;
       const bias=-drop*u+.002*sin(u*PI),edgeFold=j===n?.0025:0;
       const x=(a+(b-a)*u)*s,y=h+bias-edgeFold;
       const depth=z+sweep*u+.0012*sin(13*u+z*25)+edgeFold;
       p.push(x,y,depth);
       if(j===n-1)piping.push([x,y+.0006,depth-.0006]);
       dye.set(ink).multiplyScalar(j===n?.42:.89+.041*sin(14*u+z*44));
       c.push(dye.r,dye.g,dye.b);
       if(!i||!j)continue;
       const l=k-n-1;
       if(s>0)index.push(l-1,l,k,l-1,k,k-1);
       else index.push(l-1,k,l,l-1,k-1,k)
     }
   }
   if(!jacket)cord(body,edge,.00125,piping);
   panel(s,linen,[
     [.63,-.001,.044,.003,-.004,.43],[.604,-.001,.074,.003,.002,.68],
     [.583,-.001,.081,.004,-.011,.7],[.566,-.001,.08,.004,-.009,.78],
     [.558,-.001,.081,.004,-.008,.81],[.548,-.001,.079,.004,-.006,.94],
     [.536,-.001,.078,.002,-.004,.97],[.51,-.001,.076,.002],[.46,-.001,.066,.003],
     [.397,-.001,.045,.003],[.324,-.001,.016,.002,0,.63]
   ],.0026,true);
   panel(s,lapel,[
     [.609,.079,.09,-.001,-.009,.58],[.586,.077,.129,.005,-.009,.81],
     [.559,.074,.135,.01,.002],[.522,.071,.125,.015,.013],
     [.517,.074,.151,.013,-.013,.71],[.477,.061,.136,.012,-.016],
     [.42,.042,.11,.012,-.007],[.353,.015,.082,.009,-.004],
     [.291,-.001,.053,.011,0,.86],[.215,-.001,.003,.006,0,.71]
   ],.0038);
   const boundary=[[.146,.5],[.132,.465],[.106,.416],[.08,.352],[.051,.288],[.004,.218]];
   cord(body,edge,.0011,boundary.map(([x,y])=>[s*x,y,depth(x,y)-.013]));
   // The collar comes off the neckband, folds over and returns against
   // the lapel. Close each leaf underneath so its far edge has thickness.
   const leaf=[
     [.646,.012,.053,.004,-.005,.77,-.014],[.643,.014,.067,.009,-.008,.95,-.017],
     [.637,.016,.069,.014,-.013,1,-.016],[.63,.021,.072,.017,-.017,.97,-.013],
     [.619,.024,.073,.018,-.017,.95,-.008],[.606,.028,.073,.017,-.014,.98,-.004],
     [.59,.037,.071,.016,-.011,1,-.002],[.576,.047,.067,.014,-.009,.98,-.002],
     [.561+s*.004,.056,.063,.012,-.003,.94],[.555+s*.004,.06,.061,.011,0,.86]
   ];
   panel(s,linen,leaf,.0051);
   const line=[];
   for(const [y,x,,pad] of leaf)line.push([s*(x+.0011),y,depth(x,y)-pad-.0003]);
   cord(body,0xb8ac9c,.00063,line.slice(1,-1));
   panel(s,0x897868,leaf.slice(1).reverse().map(([y,x,b,t,r])=>[y-.0008,x,b,t-.002,r,.72]),.003);
 }
 // A small four-in-hand pulled tight on the long blade. The wrap runs
 // diagonally over the knot and pinches the silk into a hollow below it.
 function silk(rows,knot){
   const n=40;
   for(const [i,[h,x0,w,hull,r,roll,tone]] of rows.entries()){
     const start=p.length/3;
     for(let j=0;j<n;j++){
       const a=j*2*PI/n,u=sin(a),back=cos(a),front=max(0,-back);
       const x=x0+w*u,y=h+roll*u+.001*back;
       const centre=Math.exp(-((u+.14)**2)*11);
       const dimple=clamp((y-.526)*18)*front*centre;
       const crease=knot?.0016*front*sin(5*u+68*(y-.604)):.0052*dimple;
       const z=depth(x,y)-hull+r*back+crease;
       p.push(x,y,z);
       const band=knot?cos(4*u+67*(y-.604)):1-.85*dimple;
       dye.set(jacket?0x975934:knot?0x772130:0x661927).multiplyScalar(tone*(.54+.34*front+.16*band));
       c.push(dye.r,dye.g,dye.b);
       if(i){
         const k=start+j,l=start+(j+1)%n;
         index.push(k-n,k,l,k-n,l,l-n)
       }
     }
   }
 }
 silk([[.602,0,.014,.013,.006,.001,.43],[.582,0,.014,.014,.009,.001,.6],
   [.572,.001,.015,.014,.009,0,.83],[.55,.001,.017,.014,.007,0,.96],
   [.509,.002,.019,.014,.005,0,.94],[.458,.003,.023,.017,.005,-.001,1],
   [.417,.002,.025,.015,.004,-.001,.96],[.372,0,.021,.009,.004,0,.79],
   [.343,0,.011,.004,.002,0,.46],[.32,0,.002,0,.001,0,.41]],false);
 silk([[.642,-.002,.014,.017,.003,.001,.35],[.638,-.002,.022,.019,.012,.002,.74],
   [.633,-.002,.024,.024,.014,.003,.98],[.625,-.001,.024,.023,.015,.002,1.06],
   [.611,0,.021,.023,.015,.002,1],[.598,.001,.017,.022,.014,.001,.96],
   [.591,.001,.015,.022,.013,.001,.9],[.588,.001,.014,.021,.012,.001,.67],
   [.587,.001,.011,.017,.007,.001,.32]],true);
 box(body,0xba8e54,.003,.452,-.192,.05,.004,.006,.036);
 box(body,0xfde3b4,.003,.453,-.195,.05,.001,.001,.036);
 oval(body,0xe7c78e,.022,.452,-.196,.003,.003,.001);
 panel(-1,red,[[.423,.124,.13,.014],[.406,.11,.159,.016,.005],[.389,.103,.168,.014,0,.61]],.004);
 panel(-1,ink,[[.396,.105,.173,.018,.004],[.39,.103,.173,.02,.005],[.381,.104,.171,.017,.005,.68]],.002);
 for(const y of [.292,.218,.144,.07]){
   const z=depth(0,y)-.016;
   oval(body,0x100f13,0,y,z,.01,.01,.003);
   oval(body,0xa67d46,0,y,z-.002,.0077,.0077,.0024);
   oval(body,0x211e24,0,y,z-.004,.0059,.0059,.0015);
   for(const x of [-.0018,.0018])oval(body,0xa49284,x,y,z-.005,.001,.002,.0006)
 }
 if(jacket)return;
 // The chain has slack between a waistcoat button and its pocket.
 const arc=[];
 for(let i=0;i<=32;i++){
   const t=i/32,x=.122*t,y=.218-.078*t-.045*sin(t*PI),z=depth(x,y)-.017-.008*sin(t*PI);
   arc.push([x,y,z]);if(!(i%2))oval(body,0xb19060,x,y,z,.002,.002,.002)
 }
 cord(body,0x916d44,.0011,arc);
}

// Shade the sleeve and skin in the frame of the joint, so that the
// pattern turns with his arm instead of sliding through the fabric.
export function fabric(T,actor,room,polo=false){
 const shirt=actor.body.children.find(o=>o.isMesh).material;
 // Attach the sheet to the material so the room owns its WebGL lifetime.
 const textile=room&&fibres(T,room);
 if(textile)shirt.weaveMap=textile.weaveMap.value;
 // Sew the top of the sleeve into the armhole. The underarm travels
 // with the arm. The upper seam stays on the torso when he lifts.
 const arms=actor.limbs.map(({arm,s})=>{
   const g=arm.children.find(o=>o.isMesh).geometry,p=g.attributes.position;
   const seam=new Int8Array(p.count);
   for(let i=0;i<p.count;i++){
     const x=p.getX(i)*s,y=p.getY(i);
     const t=clamp((y+.12-.64*x)/.214);
     seam[i]=s*Math.round(t*t*(3-2*t)*127)
   }
   g.setAttribute('seam',new T.Int8BufferAttribute(seam,1,true));
   return arm.quaternion
 });
 shirt.defaultAttributeValues={seam:[0]};
 const coat=shirt.onBeforeCompile;
 shirt.defines={...shirt.defines,CLUB_LINEN:1};
 if(textile)shirt.defines.WOVEN=1;
 if(polo)shirt.defines.POLO=1;
 shirt.onBeforeCompile=function(program){
   coat.call(this,program);
   if(textile)Object.assign(program.uniforms,textile);
   program.uniforms.cuffLeft={value:arms[0]};
   program.uniforms.cuffRight={value:arms[1]};
   program.uniforms.throat={value:actor.head.quaternion};
   program.uniforms.pivot={value:actor.head.position};
   program.vertexShader=`
     attribute float seam;
     uniform vec4 cuffLeft, cuffRight, throat;
     uniform vec3 pivot;
     varying vec3 localCloth;
     vec3 untwist(vec3 p,vec4 q){
       return p+2.*cross(q.xyz,cross(q.xyz,p)-q.w*p);
     }
   `+program.vertexShader.replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     vec4 swing=seam<0.?cuffLeft:cuffRight;
     vec4 unroll=normalize(mix(vec4(0.,0.,0.,1.),swing,abs(seam)));
     // The wrist, legs and head all have local origins. Only the
     // neck reaches above 64 cm in its own (torso) coordinates.
     bool neck=position.y>.643;
     if(neck)unroll=normalize(mix(vec4(0.,0.,0.,1.),vec4(-throat.xyz,throat.w),smoothstep(.643,.763,position.y)));
     objectNormal=untwist(objectNormal,unroll);
   `).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     localCloth=position;
     transformed=neck?untwist(position-pivot,unroll)+pivot:untwist(position,unroll);
   `);
   program.fragmentShader=`
     ${textile?weave:''}
     varying vec3 localCloth;
     float thread(float phase){
       return sin(phase)*(1.-smoothstep(.62,3.2,fwidth(phase)));
     }
   `+program.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec3 a=localCloth;
     float cotton=smoothstep(.12,.39,vColor.g)*smoothstep(.68,.87,vColor.g/max(.001,vColor.r));
     float vest=1.-smoothstep(.027,.091,vColor.r);
     float stripe=thread(2140.*(a.x-.613*a.z)+.52*sin(48.*a.y));
     float yarn=thread(4237.*(a.y+.12*a.z))*thread(3820.*(a.x-.821*a.z));
     float twill=thread(2331.*(a.y+.59*a.x-.37*a.z));
     float silk=smoothstep(.02,.061,vColor.r)*(1.-smoothstep(.15,.21,vColor.g/max(vColor.r,.02)));
     #ifdef POLO
       cotton=max(cotton,silk);
       silk=0.;
     #endif
     float skin=smoothstep(.14,.31,vColor.r)*(1.-cotton)*(1.-silk);
     float veins=sin(57.*a.x+91.*a.z+1.49*sin(33.*a.y))+sin(95.*a.y+1.9*sin(34.*a.z));
     vec3 poresAt=(a+.24)*1123.;
     vec3 h=fract(floor(poresAt)*vec3(.1031,.103,.0973));
     h+=dot(h,h.zxy+33.33);
     float pores=(fract((h.x+h.y)*h.z)-.5)*(1.-smoothstep(.84,2.77,length(fwidth(poresAt))));
     float fabric=sin(68.*a.y+3.5*sin(49.*a.x+4.*a.y)+12.*a.z)*sin(27.*a.y-16.*a.x);
     diffuseColor.rgb*=1.+cotton*(.037*stripe+.116*yarn+.044*twill+.087*fabric)+vest*(.135*stripe+.131*twill+.083*fabric)+silk*(.17*twill+.082*stripe);
     // Tiny woven diamonds in the silk, fading out at room distance.
     vec2 bias=(a.xy+vec2(-.15,.52)*a.z)*vec2(84.,73.);
     vec2 cell=abs(fract(vec2(bias.x+.49*bias.y,bias.y))-.5);
     float fuzz=clamp(length(fwidth(bias)),.039,.292);
     float dotMask=1.-smoothstep(.113-fuzz,.113+fuzz,cell.x+cell.y);
     diffuseColor.rgb+=silk*dotMask*vec3(.31,.173,.064)*(1.-smoothstep(.137,.291,fuzz));
     // Draped cloth gathers in oblique ridges between the armpit and cuff.
     float wrinkle=sin(92.*a.y+47.*a.x+5.1*sin(23.*a.z+.6)+1.34*sin(39.*a.y));
     float sleeve=smoothstep(.098,.192,-a.y)*cotton;
     diffuseColor.rgb*=1.+sleeve*(.109*wrinkle-.128*pow(.5-.5*wrinkle,5.));
     float palm=(1.-smoothstep(.013,.047,abs(a.x)))*(1.-smoothstep(.012,.088,abs(a.y)));
     float tendons=thread(296.*(a.z+.079*a.y)+.56*veins);
     float forearm=smoothstep(.029,.067,a.y)*(1.-smoothstep(.17,.21,a.y));
     float vessel=sin(167.*a.z-21.*a.y+32.*a.x+veins*.49+.34*wrinkle);
     float line=smoothstep(.774,.992,vessel)*forearm;
     float grain=.224*pores+.065*veins+.054*palm*tendons+.044*wrinkle;
     diffuseColor.rgb*=1.+skin*(grain-vec3(.124,.054,.047)*line-vec3(.087,.019,.002));
     #ifdef WOVEN
       vec2 threads=a.xy+vec2(-.77,.51)*a.z;
       float surface=clamp(1.74*denim(threads)*vest+linen(threads)*cotton+leatherGrain(a)*skin,-.31,.33);
       diffuseColor.rgb*=1.+surface;
     #endif
     // Soft shadows in the open cuff and under the spread collar.
     float cuff=exp(-abs(a.y+.089)*85.)*smoothstep(.022,.049,length(a.xz));
     float under=exp(-abs(a.y-.607)*46.)*(1.-smoothstep(.058,.145,abs(a.x)));
     float shade=exp(-abs(a.y-.652)*19.)*smoothstep(.0,.049,-a.z);
     diffuseColor.rgb*=1.-.42*skin*cuff-.311*under-.33*skin*shade;
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     roughnessFactor=mix(roughnessFactor,.553,silk);
     roughnessFactor=mix(roughnessFactor,.577-.12*pores,skin);
   `).replace('#include <normal_fragment_maps>',`
     #include <normal_fragment_maps>
     float roll=sin(59.*a.y+18.*a.z+4.3*sin(15.*a.x+.41)+2.62*sin(21.*a.z));
     float body=smoothstep(.069,.123,length(a.xz));
     float tail=smoothstep(.026,.089,-a.y);
     float threadMask=max(vest,(1.-smoothstep(.037,.11,vColor.r-vColor.b))*(1.-skin));
     float wool=threadMask*max(body,tail);
     float fold=(.00123*roll+.00058*wrinkle+.00062*fabric)*wool;
     fold+=.00039*wrinkle*cotton+.000039*twill*max(cotton,wool);
     fold+=skin*(.000055*pores+.00034*line+.00014*veins);
     #ifdef WOVEN
       fold+=.00031*surface;
     #endif
     vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
     vec3 across=cross(dy,normal),along=cross(normal,dx);
     float det=dot(dx,across);
     vec3 tilt=sign(det)*(dFdx(fold)*across+dFdy(fold)*along)/max(abs(det),1.e-9);
     normal=normalize(normal-tilt/max(1.,length(tilt)*2.4));
   `).replace('#include <opaque_fragment>',`
     // Wool lights along its nap. Shade the creases with the room lights
     // as well as the fibre colour printed onto the underlying material.
     outgoingLight+=vec3(.039,.031,.026)*vest*pow(grazing,2.32);
     #include <opaque_fragment>
   `)
 };
}

export function dress(T,actor){
 fabric(T,actor,actor.root);
 for(const limb of actor.limbs)limb.flex=bareWrist(T,limb.wrist,limb.s);
 return spectacles(T,actor.head)
}

// One continuous surface runs from the rolled sleeve to the fingers.
// Bring the upper rings back to the elbow without twisting the skin
// when the wrist rolls 90 degrees from the bar onto the glass.
export function bareWrist(T,wrist,side,elbow){
 const g=wrist.children.find(o=>o.isMesh).geometry;
 const {position,normal,color}=g.attributes;
 const n=wrist.userData.sides;
 // The tendons fan out as they approach the knuckles. Preserve the
 // contact surface on the inside of the hand when he rolls the wrist.
 for(let i=0;i<position.count;i++){
   const x=position.getX(i)*side,y=position.getY(i),z=position.getZ(i);
   const along=clamp(-y/.09),across=z/(.011+.0096*along);
   const outer=clamp(x*93),ridge=.5-.5*cos(2*PI*across);
   const line=outer*clamp(.5-y*19)*ridge**2;
   const hand=outer*clamp(-y*34);
   position.setX(i,side*(x+line*(.001+.0027*along**3)+.0011*hand));
   const light=1+.15*line-.12*hand*(1-ridge)-.18*clamp((along-.91)*11);
   color.setXYZ(i,color.getX(i)*light,color.getY(i)*light,color.getZ(i)*light)
 }
 position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
 const rest=position.array.slice(),up=new T.Vector3(0,1,0),v=new T.Vector3();
 const bend=new T.Quaternion(),arc=new T.Quaternion();
 const joint=new T.Quaternion(),hinge=new T.Quaternion(),above=new T.Vector3(),pivot=new T.Vector3();
 return ()=>{
   v.copy(up).applyQuaternion(arc.copy(wrist.quaternion).invert());
   bend.setFromUnitVectors(up,v);
   if(elbow){
     // With short sleeves the same surface extends around the elbow.
     // Pivot the upper rings in the wrist's local frame.
     above.copy(up).applyQuaternion(joint.copy(elbow.quaternion).invert()).applyQuaternion(arc);
     hinge.setFromUnitVectors(v,above);
     pivot.copy(v).multiplyScalar(-wrist.position.y)
   }
   for(let j=0;j<position.count;j+=n){
     const y=rest[j*3+1];
     if(y<-.03)break;
     arc.identity().slerp(bend,T.MathUtils.smoothstep(y,-.028,.027));
     const lift=elbow&&T.MathUtils.smoothstep(y,.205,.334);
     if(lift)joint.identity().slerp(hinge,lift);
     for(let i=j;i<j+n;i++){
       v.fromArray(rest,i*3).applyQuaternion(arc);
       if(lift)v.sub(pivot).applyQuaternion(joint).add(pivot);
       position.setXYZ(i,v.x,v.y,v.z)
     }
   }
   position.needsUpdate=true;
   g.computeVertexNormals()
 }
}

// An indigo-edged tea towel runs from the bottom of the water glass,
// over its lip, then hangs free on the outside. Keep the stripes on
// the same yarn even as the loose hem swings through the light.
export function barTowel(T){
 const cloth=new T.PlaneGeometry(1,1,54,52),p=cloth.attributes.position;
 const thread=new T.Color(),colours=[];
 for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getY(i)*2;
   const w=abs(v),front=v>0;
   const cuff=abs(u)>.47||w>.961,band=abs(u)>.397&&abs(u)<.431;
   const loose=w*w,crease=12.9*u+2.1*v+.38*sin(8*u+2.71*v);
   const ripple=.47*sin(crease)+.31*cos(24*u-v*3)+.22*sin(35*u+v);
   const hang=.086+.037*(.5-u)+.018*cos(5.96*u+.42);
   const radius=.061+.009*Math.tanh(17*v)+.003*(ripple+1)
     +(front?loose*(.018+.011*ripple-.011*u):-.012*loose);
   const angle=1.965*u+.078*sin(4.83*v-2.75*u)+.216*loose;
   const y=.158+.007*ripple+.002*sin(38*u+2*v)+.002*Number(cuff)
      -(front?hang:.108)*(Math.sqrt(v*v+.0025)-.05);
   p.setXYZ(i,sin(angle)*radius,y,cos(angle)*radius);
   thread.set(band||w>.845&&w<.926?0x2b4453:abs(u)>.443&&abs(u)<.46?0x953a21:0xc9bfac);
   thread.multiplyScalar((front?1:.68)*(.87+.097*ripple+.054*sin(93*u+v))*(cuff?.73:1));
   colours.push(thread.r,thread.g,thread.b)
 }
 cloth.setAttribute('color',new T.Float32BufferAttribute(colours,3));
 cloth.computeVertexNormals();
 return new T.Mesh(cloth,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.94}))
}

// Position and orientation are in the chest frame. The shoulder and
// forearm lengths are the distances between the joints in cityHero.
export function armPose(T){
 const pole=new T.Vector3(),forearm=new T.Vector3(),down=new T.Vector3(0,-1,0);
 const turn=new T.Quaternion();
 return ({arm,elbow,wrist,s},reach,orientation,swivel=0,guide=null)=>{
   reach.sub(arm.position);
   const d=min(.566,max(.04,reach.length())),along=(.297**2-.27**2+d*d)/(2*d);
   reach.normalize();
   if(guide)pole.copy(guide);else pole.set(s*.49,-.83,.56);
   pole.addScaledVector(reach,-pole.dot(reach)).normalize();
   if(swivel)pole.applyAxisAngle(reach,swivel);
   pole.multiplyScalar(Math.sqrt(max(0,.297**2-along**2))).addScaledVector(reach,along);
   forearm.copy(reach).multiplyScalar(d).sub(pole).normalize();
   arm.quaternion.setFromUnitVectors(down,pole.normalize());
   turn.setFromUnitVectors(down,forearm);
   elbow.quaternion.copy(arm.quaternion).invert().multiply(turn);
   wrist.quaternion.copy(turn).invert().multiply(orientation)
 }
}
