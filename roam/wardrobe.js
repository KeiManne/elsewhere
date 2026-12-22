// Smooth cross sections for instanced walkers. Share vertices round each
// sleeve and trouser leg. Split only the back seam to wrap the cloth UVs.
// Rows are height, half-width, depth, fore/aft bias and ambient occlusion.
const patterns={
 neck:[1,16,[
   [.495,.107,.118,.012,.19],[.537,.087,.093,.011,.37],[.562,.072,.078,.008,.54],
   [.579,.067,.071,.008,.82],[.592,.064,.068,.009,.87],[.61,.062,.067,.011,.78],
   [.626,.063,.068,.013,.62],[.654,.069,.077,.017,.58],[.704,.077,.078,.018,.32]]],
 jacket:[2,12,[
   [-.114,.026,.022,0,.39],[-.122,.19,.131,0,.6],[-.087,.201,.136,0,.86],
   [-.047,.189,.13,0,.68],[-.011,.196,.143],[.046,.185,.139,0,.84],
   [.097,.191,.137],[.153,.181,.126,.003,.82],[.28,.185,.13,-.004],
   [.39,.213,.142,-.008],[.47,.237,.114,.004],[.542,.203,.097,.008],
   [.556,.112,.089,.008,.67],[.574,.091,.078,.009],[.57,.056,.057,.006,.49]]],
 raincoat:[6,18,[
   [-.181,.035,.041,.011,.44],[-.187,.209,.156,.01,.55],[-.178,.221,.163,.007],
   [-.165,.218,.16,.007,.83],[-.123,.211,.159],[.013,.206,.153,.004,.94],
   [.078,.201,.15,.006,.81],[.145,.199,.151],[.249,.204,.148,0,.89],
   [.358,.218,.159,-.006],[.438,.236,.143,.003],[.49,.24,.13,.008,.92],
   [.524,.203,.117,.012],[.541,.154,.102,.013,.67],[.533,.134,.109,.016,.53],
   [.566,.131,.108,.013],[.59,.119,.102,.009,.79],[.594,.094,.083,.011,.55],[.553,.074,.072,.011,.45]]],
 sleeve:[3,10,[
   [-.015,.033,.036,0,.39],[-.004,.047,.048,0,.52],[.003,.049,.048],
   [.035,.049,.049,0,.84],[.039,.048,.048,0,.59],[.048,.061,.06],
   [.066,.063,.059],[.086,.056,.058,0,.79],[.134,.065,.067,0,.96],
   [.187,.066,.066],[.226,.062,.068,0,.89],[.272,.068,.07],[.308,.068,.07],
   [.338,.061,.064],[.355,.046,.052],[.369,.001,.001]]],
 leg:[4,10,[
   [-.024,.013,.019,0,.45],[-.005,.064,.068,0,.58],[.003,.072,.079],[.019,.074,.076],
   [.039,.07,.068,0,.76],[.056,.077,.075],[.077,.067,.072,0,.76],
   [.103,.07,.07],[.193,.075,.082,.005],[.291,.079,.082,.005],[.356,.077,.08,0,.87],
   [.389,.084,.085,0,.96],[.416,.081,.084,0,.84],[.457,.088,.088,0,.97],[.499,.072,.065,0,.68],[.531,.001,.001,0,.45]]],
 shoe:[5,12,[
   [-.086,.053,.143,-.064,.49],[-.081,.061,.151,-.065,.73],[-.074,.063,.153,-.065],
   [-.054,.063,.151,-.066],[-.051,.06,.152,-.066,.74],[-.045,.059,.15,-.066,.57],[-.029,.058,.148,-.061],
   [-.014,.055,.138,-.046],[.002,.055,.114,-.029],[.033,.053,.089,-.011],[.046,.051,.069,.002,.85],
   [.053,.046,.061,.002,.64],[.048,.028,.043,.001,.35]]]
};

const silhouette={
 sleeve:[0,1,5,10,12,14,15],leg:[0,1,5,9,13,14,15],shoe:[0,3,6,8,10,12]
};
export function garment(T,name,far=false){
 const [kind,sides,profile]=patterns[name],p=[],c=[],indices=[],uv=[];
 const steps=far?6:sides;
 const rows=far?silhouette[name].map(i=>profile[i]):profile;
 for(const [row,[y,w,d,b=0,shade=1]] of rows.entries()){
   for(let j=0;j<=steps;j++){
     const a=2*Math.PI*j/steps,x=Math.sin(a),z=Math.cos(a);
     const coat=name==='raincoat',shell=coat||name==='jacket';
     const shoulder=shell&&y>=.36&&y<=.545;
     const ripple=Math.sin(a*5+.42*Math.cos(22*y))+Math.sin(a*3-6*y+.45)*.49;
     const tuck=coat?Math.sin(a*4+8*y)*.007+Math.sin(a*7)*.003:.0054*Math.sin(row*1.914+a*3);
     const fold=shell&&row>1&&y<.524?tuck:0;
     const throat=name==='neck';
     const tendon=throat?.0038*Math.exp(-63*(z+.74-6.39*(y-.57))**2):0;
     const crease=far?0:throat?tendon:shell?.0044*ripple:name==='shoe'?0:.0022*ripple;
     const collar=coat&&y>.53&&row>=14;
     const opening=collar?.032*Math.min(1,Math.max(0,-z))**4:0;
     const narrow=name==='shoe'?.95-.15*z:1;
     const i=p.length/3;
     p.push((w+crease)*x*narrow,y+fold-(shoulder?.032*x*x:0)-opening,b+(d+crease)*z+fold*.33);
     const jaw=throat?1-.48*Math.max(0,-z)*Math.min(1,Math.max(0,(y-.568)*19)):1;
     const value=shade*(1+fold*8+crease*13)*(shoulder?1-.21*x*x:jaw);
     c.push(value,value,value);uv.push(kind+.98*(j/steps-.5),y);
     if(j&&row)indices.push(i-steps-2,i-steps-1,i,i-steps-2,i,i-1)
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setIndex(indices);geo.computeVertexNormals();
 const n=geo.attributes.normal,join=new T.Vector3(),end=new T.Vector3();
 for(let i=0;i<n.count;i+=steps+1){
   join.fromBufferAttribute(n,i).add(end.fromBufferAttribute(n,i+steps)).normalize();
   n.setXYZ(i,join.x,join.y,join.z);n.setXYZ(i+steps,join.x,join.y,join.z)
 }
 return geo
}

// Keep the details in the existing crowd material in both cities. Stop
// drawing the threads before they alias on a distant coat or shoe.
export function seams(ink){
 const compile=ink.onBeforeCompile,key=ink.customProgramCacheKey();
 ink.customProgramCacheKey=()=>key+'-garment';
 ink.onBeforeCompile=shader=>{
   compile(shader);
   shader.vertexShader='attribute vec2 drape;varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
     #include <begin_vertex>
     cloth=vec3(uv,0.);
     if(abs(uv.x-3.5)<1.&&drape.x>.5){
       // Carry the cloth round the elbow or knee instead of closing
       // the upper piece with a second wrist or ankle cuff.
       float joint=1.-smoothstep(.002,.083,position.y);
       transformed.xz*=1.+joint*(uv.x<3.5?.26:.095);
       transformed.y-=.014*joint;
       cloth.y+=1.;
     }
     bool longCoat=abs(uv.x-6.)<.5;
     if((longCoat||abs(uv.x-2.)<.5)&&position.y<.34){
       float lean=mix(drape.x,drape.y,smoothstep(-.124,.124,position.x));
       if(lean>1.24){
         float rise=-cos(lean),run=max(.57,sin(lean));
         float lap=1.-smoothstep(-.056,.056,position.z);
         float fold=1.-smoothstep(-.19,.31,position.y);
         transformed.x*=1.+.147*fold;
         transformed.z-=lap*fold*(longCoat?.153:.087)*(1.-rise)*run;
         float surface=(.102-transformed.z*rise)/run;
         transformed.y+=lap*max(0.,surface-position.y);
       }else if(position.y<.138){
         float a=clamp(lean,-.67,.94);
         float hem=1.-smoothstep(longCoat?-.196:-.133,.108,position.y);
         float front=1.-smoothstep(-.143,.024,position.z);
         float rear=smoothstep(-.03,.134,position.z);
         float lift=.091*a*a+.013*abs(a);
         transformed.y+=hem*lift*(.77+.23*front);
         transformed.x*=1.+hem*(longCoat?.064:.133);
         float reach=longCoat?(a>0.?.18:.13):(a>0.?.127:.098)*(1.-.77*smoothstep(.127,.20,abs(position.x)));
         transformed.z-=hem*(reach*a+(.037+.065*abs(a))*(front-rear));
         float tension=sin(43.*position.x+2.*a+position.y*8.);
         transformed.z+=.006*hem*tension*(1.-.59*abs(a));
       }
     }
     #ifdef USE_INSTANCING_COLOR
       cloth.z=fract(dot(instanceColor.rgb,vec3(13.19,47.17,19.28)));
     #endif
`);
   shader.fragmentShader='varying vec3 cloth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(cloth.x>1.5&&vViewPosition.z<19.){
       bool upper=cloth.y>.9;
       float part=floor(cloth.x+.5),x=abs(cloth.x-part),h=upper?cloth.y-1.:cloth.y;
       float aa=max(.0007,fwidth(h)+.31*fwidth(x));
       float weight=1.-smoothstep(6.,19.,vViewPosition.z);
       vec3 base=diffuseColor.rgb;
       float thread=(1.-smoothstep(.001,.0041,aa))*cos((h+.183*x)*1271.);
       base*=.977+.043*thread;
       // Follow the direction of the weft around the cloth. Keep both
       // sides of the seam continuous when the material turns away.
       float detail=1.-smoothstep(.0017,.007,aa);
       float warp=sin(x*551.+sin(h*111.));
       float bias=sin(712.*h+341.*x);
       base*=1.+(.044*warp+.066*bias)*detail;
       // Tension folds run out from a bent elbow or the side seam. Pull
       // the highlight towards the crest and seat the shadow beside it.
       if(part>5.5||part<4.5){
         if(part>5.5){
           float a=sin(61.*x+9.*h+1.38*sin(13.*h+4.*x));
           float ripple=(.5+.5*a)*(.5+.5*a);
           float pull=(1.-smoothstep(.11,.38,abs(h+.047)))*smoothstep(.012,.128,x);
           base*=1.+(.33*ripple-.108)*pull;
           float storm=abs(h-.335-.107*x-.013*sin(8.*x));
           base*=1.-.31*(1.-smoothstep(.002,.006+aa,storm));
           base+=vec3(.023,.016,.012)*(1.-smoothstep(.001,.003+aa,abs(storm-.006)));
         }
         float at=part>5.5?.15:.21;
         float along=h-at+.117*cos(15.*x+cloth.z*9.)*sin(13.*h+.81);
         float fold=sin(along*72.+2.7*sin(along*44.+11.*x)+3.*x+cloth.z);
         float bunch=part>5.5?smoothstep(.028,.21,x)*(1.-smoothstep(.12,.39,abs(h-.114))):
           smoothstep(.086,.29,h);
         base*=1.+(.091*fold-.289*pow(max(0.,-fold),4.))*bunch*(1.-smoothstep(.007,.027,aa));
       }
       if(part>5.5){
         float zip=1.-smoothstep(.003,.007+aa,x);
         float lip=1.-smoothstep(.002,.006+aa,abs(x-.013));
         float opening=smoothstep(.405,.575,h);
         float facing=1.-smoothstep(.006+opening*.062,.01+opening*.062+aa,x);
         float seam=abs(h-.372-.143*min(x,.24));
         float yoke=1.-smoothstep(.002,.006+aa,seam);
         float pocket=abs((h-.058)*.54-x+.135);
         float welt=(1.-smoothstep(.004,.009+aa,pocket))*(1.-smoothstep(.061,.078,abs(h-.065)));
         float stitch=1.-smoothstep(.001,.004+aa,abs(pocket-.011));
         float hem=1.-smoothstep(.002,.006+aa,abs(h+.161));
         float join=1.-smoothstep(.003,.009+aa,abs(x-.249));
         float baffle=fract((h+.036*min(x,.25))/.116);
         if(cloth.z>.49)base*=.866+.134*sin(3.14159*baffle);
         base*=1.-.31*yoke-.29*hem-.42*welt-.21*join-.43*lip;
         base=mix(base,vec3(.022,.02,.018),facing);
         base+=zip*vec3(.173,.148,.113)*(.54+.46*cos(h*578.)*detail)*(1.-opening);
         base+=vec3(.094,.086,.069)*stitch*detail*(1.-smoothstep(.051,.076,abs(h-.063)));
         float teeth=smoothstep(.414,.426,h)*(1.-smoothstep(.454,.457,h));
         base+=teeth*zip*vec3(.377,.294,.209);
         if(cloth.x>part+.083&&cloth.x<part+.124&&abs(h-.335)<.013){
           base=mix(base,vec3(.59,.553,.471),.65*detail);
           base*=.49+.51*step(.32,fract(h*172.));
         }
       }else if(part<2.5){
         bool zip=cloth.z>.27;
         float hem=1.-smoothstep(.003,.008+aa,abs(h+.052));
         float neck=smoothstep(.436,.57,h)*smoothstep(.472,.557,h+x*.27);
         float trim=zip?.008:.03;
         float opening=trim+smoothstep(zip?.385:.41,.572,h)*(zip?.035:.064);
         float facing=1.-smoothstep(opening-aa,opening+aa,x);
         float lining=zip?1.:smoothstep(.32,.42,h);
         float welt=(1.-smoothstep(.002,.008+aa,abs(x-opening)))*lining;
         float badge=abs(x-.122)+max(0.,abs(h-.333)-.006)*.6;
         float pin=(1.-smoothstep(.008,.015+aa,badge))*(cloth.z>.47&&cloth.x>part?1.:0.);
         float rib=1.-smoothstep(.004,.011+aa,abs(h-.365));
         base*=1.-.33*neck-.26*hem;
         if(cloth.z<.27)base=mix(base,vec3(.42,.385,.32),.29*rib);
         base=mix(base,mix(vec3(.045,.039,.034),vec3(.497,.463,.389),cloth.z)+base*.11,lining*facing);
         base=mix(base,vec3(.019,.012,.011),.79*welt);
         base+=(vec3(.29,.206,.132)*pin+.071*welt*(.5+.5*cos(h*607.)))*(1.-smoothstep(.002,.009,aa));
       }else if(part<4.5){
         float seam=1.-smoothstep(.002,.007+aa,abs(x-.25));
         float cuff=upper?0.:1.-smoothstep(.002,.006+aa,abs(h-.033));
         base*=1.-.33*seam-.24*cuff;
         if(part<3.5){
           float knit=upper?0.:1.-smoothstep(.027,.04,h);
           base*=1.-.18*knit+.079*knit*detail*cos(x*493.);
           base*=1.-.16*(1.-smoothstep(.002,.01+aa,abs(h-.291+.065*x)));
         }else{
           float pale=(1.-smoothstep(.038,.172,x))*smoothstep(.08,.22,h);
           float topstitch=1.-smoothstep(.001,.004+aa,abs(abs(x-.25)-.012));
           base+=vec3(.027,.027,.023)*pale+vec3(.091,.057,.029)*topstitch*detail;
         }
       }else{
         float rim=1.-smoothstep(.002,.006+aa,abs(h+.051));
         float sole=1.-smoothstep(-.055,-.048,h);
         vec3 rubber=cloth.z>.3?vec3(.462,.42,.343):vec3(.093,.085,.071);
         base=mix(base,rubber,.81*sole)*(1.-.49*rim);
         float curve=h+.014+.05*smoothstep(.056,.192,x);
         float panel=1.-smoothstep(.001,.005+aa,abs(curve));
         float hole=1.-smoothstep(.005,.01+aa,abs(x-.049));
         float angle=(x-.05)*.22;
         float crossLace=min(abs(fract((h-angle)*58.)-.5),abs(fract((h+angle)*58.)-.5));
         float lace=(1.-smoothstep(.044,.058+aa,x))*(1.-smoothstep(.031,.039,h))*smoothstep(-.021,-.016,h);
         base=base*(1.-.41*panel-.57*hole)+vec3(.346,.326,.29)*lace*(1.-smoothstep(.12,.22+33.*aa,crossLace));
       }
       diffuseColor.rgb=mix(diffuseColor.rgb,base,weight);
     }`)
 }
}
