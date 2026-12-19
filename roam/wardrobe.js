// Smooth cross sections for instanced walkers. Share vertices round each
// sleeve and trouser leg. Split only the back seam to wrap the cloth UVs.
// Rows are height, half-width, depth, fore/aft bias and ambient occlusion.
const patterns={
 jacket:[2,12,[
   [-.114,.026,.022,0,.39],[-.122,.19,.131,0,.6],[-.087,.201,.136,0,.86],
   [-.047,.189,.13,0,.68],[-.011,.196,.143],[.046,.185,.139,0,.84],
   [.097,.191,.137],[.153,.181,.126,.003,.82],[.28,.185,.13,-.004],
   [.39,.213,.142,-.008],[.47,.237,.114,.004],[.542,.203,.097,.008],
   [.556,.112,.089,.008,.67],[.574,.091,.078,.009],[.57,.056,.057,.006,.49]]],
 sleeve:[3,8,[
   [-.017,.001,.001,0,.4],[0,.051,.048,0,.61],[.041,.053,.049,0,.84],[.068,.063,.057],
   [.102,.055,.058,0,.83],[.215,.065,.071],[.307,.066,.073],[.349,.058,.057],[.373,.001,.001]]],
 leg:[4,8,[
   [-.034,.002,.002,0,.45],[-.006,.067,.082,0,.68],[.04,.078,.085],[.077,.072,.077,0,.8],
   [.182,.077,.082],[.357,.084,.087],[.46,.089,.091,0,.83],[.505,.062,.065,0,.68],[.529,.001,.001,0,.45]]],
 shoe:[5,10,[
   [-.086,.055,.143,-.064,.48],[-.077,.06,.153,-.065],[-.05,.061,.152,-.066],
   [-.045,.059,.151,-.064,.61],[-.017,.058,.147,-.059],[.007,.054,.112,-.025],
   [.047,.053,.07,.001,.85],[.056,.026,.04,.001,.51]]]
};

export function garment(T,name){
 const [kind,steps,rows]=patterns[name],p=[],c=[],indices=[],uv=[];
 for(const [row,[y,w,d,b=0,shade=1]] of rows.entries()){
   for(let j=0;j<=steps;j++){
     const a=2*Math.PI*j/steps,x=Math.sin(a),z=Math.cos(a);
     const shoulder=name==='jacket'&&row>=9&&row<=11;
     const fold=name==='jacket'&&row>1&&row<10?.0054*Math.sin(row*1.914+a*3):0;
     const i=p.length/3;
     p.push(w*x,y+fold-(shoulder?.029*x*x:0),b+d*z+fold*.33);
     const value=shade*(1+fold*9)*(shoulder?1-.21*x*x:1);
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
   shader.vertexShader='varying vec3 cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
     #include <begin_vertex>
     cloth=vec3(uv,0.);
     #ifdef USE_INSTANCING_COLOR
       cloth.z=fract(dot(instanceColor.rgb,vec3(13.19,47.17,19.28)));
     #endif
`);
   shader.fragmentShader='varying vec3 cloth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(cloth.x>1.5&&vViewPosition.z<19.){
       float part=floor(cloth.x+.5),x=abs(cloth.x-part),h=cloth.y;
       float aa=max(.0007,fwidth(h)+.31*fwidth(x));
       float weight=1.-smoothstep(6.,19.,vViewPosition.z);
       vec3 base=diffuseColor.rgb;
       float thread=(1.-smoothstep(.001,.0041,aa))*cos((h+.183*x)*1271.);
       base*=.977+.043*thread;
       if(part<2.5){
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
         base*=1.-.21*(1.-smoothstep(.003,.012+aa,abs(x-.25)));
       }else{
         if(h<-.05)base=mix(base,vec3(.235,.207,.18),.48);
         float lace=(1.-smoothstep(.053,.085,x))*(1.-smoothstep(.04,.083,abs(h)))*smoothstep(-.02,.007,h);
         base+=.19*lace*(.5+.5*cos(h*418.+x*35.))*(1.-smoothstep(.002,.011,aa));
       }
       diffuseColor.rgb=mix(diffuseColor.rgb,base,weight);
     }`)
 }
}
