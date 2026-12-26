import {pit} from './pitBay.js';
import {racePaint} from './racePaint.js';
import mark from './surfaces/fastlane.png';

const {PI,sin,cos,abs,pow,sign,max,min}=Math;
const tau=PI*2;
const scarlet=0xe91728,red=0xc10d1d,wine=0x560917,ivory=0xfff6e5;
const tyre=0x242328,black=0x0d0e12,carbon=0x292a2d,rim=0x49474b,bronze=0xba8b53;
const rubber=0,weave=1,paint=2,alloy=3,glow=4;
const crest=[0,0,512,68],number=[0,68,166,112],lettering=[184,72,324,45],wheel=[184,120,324,59];

// Everything printed on the car fits on a single one-channel transfer.
function transfers(T){
 const canvas=document.createElement('canvas');
 canvas.width=512;canvas.height=192;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const ink=new T.DataTexture(new Uint8Array(512*192),512,192,T.RedFormat);
 ink.generateMipmaps=true;ink.minFilter=T.LinearMipmapLinearFilter;ink.magFilter=T.LinearFilter;ink.anisotropy=4;
 function upload(){
   const data=g.getImageData(0,0,512,192).data,p=ink.image.data;
   for(let i=0;i<p.length;i++)p[i]=data[i*4+3];
   ink.needsUpdate=true
 }
 function copy(rect,text,font){
   const [x,y,w,h]=rect;
   g.fillStyle='#fff';g.font=font+' Arial, sans-serif';
   g.textAlign='center';g.textBaseline='middle';
   g.fillText(text,x+w/2,y+h*.536,w-4)
 }
 copy(number,'31','italic 1000 140px');
 copy(crest,'Fastlane','italic 800 73px');
 copy(lettering,'F A S T L A N E','italic 800 45px');
 copy(wheel,'GTA   5.5','italic 900 53px');
 upload();
 const logo=new Image();
 logo.onload=()=>{
   g.clearRect(0,0,512,68);
   g.drawImage(logo,64,233,1512,198,0,0,512,68);upload();
   canvas.width=canvas.height=0
 };
 ink.addEventListener('dispose',()=>{logo.onload=null;canvas.width=canvas.height=0});
 logo.src=mark;
 return ink
}

function shell(T){
 const positions=[],inks=[],uv=[],indices=[];
 // A grid shares normals through the middle and splits at the lip.
 // For revolved profiles the last segment comes back to vertex zero.
 function panel(rows,cols,fn,color,finish=paint,art=null,closed=false){
   const k=positions.length/3,w=cols+Number(!closed);
   for(let i=0;i<=rows;i++)for(let j=0;j<w;j++){
     const a=i/rows,b=j/cols;
     const [x,y,z,shade=1]=fn(a,b,i,j);
     positions.push(x,y,z);
     for(const channel of [color>>16,(color>>8)&255,color&255])inks.push(min(255,Math.round(channel*shade)));
     inks.push(finish);
     if(art)uv.push((art[0]+a*(art[2]-1)+.5)*128,(art[1]+b*(art[3]-1)+.5)*(65535/192));
     else uv.push(0,0);
     if(i&&(closed||j<cols)){
       const p=k+i*w+j,q=k+i*w+(j+1)%w;
       indices.push(p-w,p,q,q,q-w,p-w)
     }
   }
 }
 function tube(a,b,r,color=carbon,finish=weave,segments=8){
   const dir=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a)).normalize();
   const v=new T.Vector3(0,abs(dir.y)<.93?1:0,abs(dir.y)<.93?0:1).cross(dir).normalize();
   const u=new T.Vector3().crossVectors(dir,v);
   panel(1,segments,(t,f)=>{
     const x=r*cos(f*tau),y=r*sin(f*tau);
     return [a[0]+(b[0]-a[0])*t+x*v.x+y*u.x,a[1]+(b[1]-a[1])*t+x*v.y+y*u.y,a[2]+(b[2]-a[2])*t+x*v.z+y*u.z]
   },color,finish,null,true)
 }
 function box(x,y,z,dx,dy,dz,color,finish=weave){
   const p=[x,y,z],size=[dx,dy,dz];
   for(let k=0;k<3;k++)for(const s of [-1,1]){
     panel(1,1,(u,v)=>{
       const q=p.slice(),i=(k+1)%3,j=(k+2)%3;
       q[k]+=s*size[k]/2;q[i]+=size[i]*(u-.5);q[j]+=size[j]*(v-.5);
       return q
     },color,finish)
   }
 }
 // The sections of each moulding describe length, centre height,
 // half-width, half-height and lateral offset. No scaled ellipsoids.
 function section(keys,power=.66){
   const round=x=>sign(x)*pow(abs(x),power);
   return (t,f,out=0)=>{
     const at=t*(keys.length-1),i=min(keys.length-2,Math.floor(at)),k=at-i;
     const a=keys[i],b=keys[i+1];
     const mix=n=>(a[n]||0)*(1-k)+(b[n]||0)*k;
     return [mix(0),mix(1)+(mix(3)+out)*round(sin(tau*f)),mix(4)+(mix(2)+out)*round(cos(tau*f))]
   }
 }
 function hull(keys,color,finish=paint,power=.66,steps=24){
   const body=section(keys,power);
   panel(keys.length-1,steps,(u,v)=>body(u,v),color,finish,null,true);
   return body
 }
 function complete(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   g.setAttribute('dye',new T.Uint8BufferAttribute(inks,4));
   g.setAttribute('uv',new T.Uint16BufferAttribute(uv,2,true));
   g.setIndex(indices);g.computeVertexNormals();
   const n=g.attributes.normal.array;
   g.setAttribute('normal',new T.Int8BufferAttribute(n.map(v=>Math.round(v*127)),3,true));
   return g
 }
 return {panel,tube,box,hull,complete}
}

function wheels({panel,tube,box}){
 for(const s of [-1,1])for(const front of [false,true]){
   const x=front?1.57:-1.876,h=.359,b=front?.803:.779,d=front?.155:.19;
   function ring(profile,color,finish=alloy,n=52){
     panel(profile.length-1,n,(_,t,i)=>{
       const [r,z,k=1]=profile[i],a=t*tau;
       return [x+r*cos(a),max(.001,h+r*sin(a)),s*(b+z),k*(.904+.096*sin(a))]
     },color,finish,null,true)
   }
   // Rounded shoulders, mould lines and the shallow dish of the wheel cover.
   ring([[.21,-d],[.301,-d],[.338,-d+.009],[.357,-d+.027],[.364,-d+.051],[.365,0],[.364,d-.051],[.357,d-.027],[.338,d-.009],[.309,d],[.237,d+.002],[.226,d-.003],[.225,d-.014]],tyre,rubber,64);
   ring([[.227,d-.039],[.226,d+.003],[.22,d+.005],[.208,d-.009],[.204,d-.05],[.02,d-.074]],black,weave);
   ring([[.224,d+.004],[.221,d+.005]],0x9a8b78);
   ring([[.234,d+.003],[.243,d+.002]],0xffbd34,paint);
   ring([[.312,d+.0008],[.316,d+.0003]],0xc68a21,paint);
   for(const i of [-1,1]){
     panel(22,1,(f,t)=>{
       const a=PI*i/2-(f-.5)*1.64*s*i,r=.275+i*(.5-t)*.053;
       return [x+r*cos(a),h+r*sin(a),s*(b+d+.003)]
     },i===1?0xffd953:0xede3ce,paint,i===1?wheel:lettering)
   }
   ring([[.201,d-.043],[.201,d-.017],[.173,d-.014],[.099,d-.017],[.079,d-.012],[.046,d-.007]],rim,weave);
   for(let i=0;i<12;i++){
     const a=tau*i/12;
     panel(1,1,(u,v)=>{
       const r=.085+.113*u,k=a+v*.129+u*.337;
       return [x+r*cos(k),h+r*sin(k),s*(b+d-.011)]
     },black,weave)
   }
   ring([[.066,d-.028],[.067,d+.009],[.049,d+.012],[.046,d-.011]],s>0?red:0x2f668b);
   ring([[.043,d-.009],[.037,d+.019],[.012,d+.019]],0xa29a8a,alloy,8);
   ring([[.013,d+.018],[0,d+.018]],black,weave,16);
   ring([[.163,-d-.012],[.204,-d-.015],[.228,-d]],black,weave,32);
   ring([[.067,-d-.059],[.066,-d+.008]],carbon,weave,22);
   for(const l of [-1,1]){
     const start=[x,.347+.083*l,s*(b-d-.019)],mount=front?.111:.102;
     for(const m of [-1,1])tube(start,[x+.368*m,front?.333+.045*l:.378+.078*l,mount*s],.018,carbon);
     tube(start,[x-.239,l===1?.266:.429,mount*s],.013,0x6c6562,alloy)
   }
   if(!front)tube([x,h,.205*s],[x,h,.64*s],.03,black);
   box(x-.074,.34,(b-d-.038)*s,.179,.245,.061,black)
 }
}

function aero({panel,tube,box,hull}){
 // Split endplates and three tapered flaps per side, with a neutral
 // centre section under the nose. The outside tips sweep back.
 for(const s of [-1,1]){
   for(let k=0;k<4;k++){
     panel(16,9,(u,v)=>{
       const z=(k?.134:0)+u*(k?.832:.966),curl=sin(u*PI),tip=pow(u,4);
       const x=2.671-.168*k-.177*tip-v*(k?.141:.186);
       const h=.081+.058*tip+.024*curl+k*(.028+.04*curl)+(.023+.027*curl)*v*v;
       return [x,h,z*s]
     },k===1?ivory:k===2?scarlet:carbon,k===0||k===3?weave:paint)
   }
   panel(5,2,(u,v,i)=>{
     const [x,y]=[[1.932,.144],[1.938,.33],[2.109,.37],[2.254,.343],[2.418,.228],[2.453,.142]][i];
     return [x,.107+(y-.107)*v,s*(.965+.011*sin(u*PI))]
   },scarlet);
   box(2.18,.119,s*.959,.535,.028,.063,black);
   tube([2.433,.107,s*.124],[2.369,.238,s*.11],.018);
   tube([2.129,.147,s*.177],[2.16,.283,s*.115],.019);
   // Floor fences and rear diffuser channels.
   for(let j=0;j<4;j++){
     const r=.075+.131*j;
     panel(1,1,(u,v)=>[-2.36+.927*u,.043+v*(.05+.144*(1-u)),s*r],carbon,weave)
   }
   for(let j=0;j<3;j++)tube([.897-.101*j,.096,s*(.424+.105*j)],[.61-.081*j,.173,s*(.474+.093*j)],.011);
   // Rear upright, beam wing and scalloped endplate.
   tube([-2.063,.186,.128*s],[-2.403,.837,.077*s],.026);
   panel(6,2,(u,v,i)=>{
     const [x,y,z]=[[-2.603,.887,.533],[-2.607,.974,.537],[-2.393,.973,.539],[-2.232,.922,.54],[-2.17,.855,.537],[-2.178,.722,.518],[-2.252,.534,.453]][i];
     return [x,.187+.17*u+(y-.187-.17*u)*v,s*(.344+(z-.344)*v)]
   },red);
   for(let i=0;i<4;i++)tube([-2.459+.031*i,.701-.027*i,.478*s],[-2.233,.681-.027*i,.475*s],.007,black);
   panel(1,1,(u,v)=>[-2.603+.279*(s>0?u:1-u),.958-v*.194,s*(.542-.045*v)],ivory,paint,number)
 }
 panel(7,18,(u,v)=>[-2.426+.34*u,.219+.114*(1-u)**2+.031*(v-.5)**2,(v-.5)*1.01],black,weave);
 for(let i=0;i<2;i++){
   const flap=(u,v)=>[-2.613+.112*(1-i)+(.259-.15*i)*v,.812+.134*i+.094*(1-v)**2+.049*(u-.5)**2,(u-.5)*1.052];
   panel(20,7,flap,i?red:carbon,i?paint:weave);
   if(!i)panel(14,6,(u,v)=>{
     const [x,y,z]=flap(.944-.888*u,.084+.812*v);
     return [x-.002,y+.002,z]
   },ivory,paint,crest)
 }
 hull([[-2.47,.321,.071,.051],[-2.39,.315,.09,.068],[-2.066,.274,.179,.099]],black,weave);
 for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++)box(-2.476,.317+.028*i,.023*j,.008,.016,.017,0xff2b11,glow)
}

function fuselage({panel,tube,hull,box}){
 // Flat floor and the narrow keel between the front suspension arms.
 hull([[-2.412,.166,.486,.021],[-1.967,.111,.505,.033],[-1.436,.078,.701,.02],[-.892,.069,.791,.017],[.566,.069,.791,.016],[.951,.081,.64,.014],[1.064,.093,.224,.011],[1.884,.162,.142,.008]],carbon,weave,.235,32);
 hull([[-2.307,.23,.146,.088],[-1.433,.216,.338,.124],[-.481,.305,.391,.182],[.363,.302,.367,.214],[.866,.345,.283,.187],[1.36,.354,.187,.144],[1.796,.319,.136,.107],[2.407,.237,.094,.047]],black,weave,.45);
 const nose=hull([[.192,.414,.298,.129],[.308,.437,.326,.181],[.47,.44,.322,.197],[.738,.458,.287,.17],[1.065,.441,.239,.153],[1.417,.407,.19,.135],[1.714,.37,.154,.118],[1.965,.326,.147,.113],[2.254,.276,.142,.102],[2.445,.233,.126,.083],[2.564,.215,.103,.068],[2.608,.209,.064,.037],[2.618,.205,.004,.003]],scarlet,paint,.632,32);
 const top=(v)=>.25+.124*(v-.5);
 panel(13,10,(a,b)=>nose(.441+.234*b,top(a),.0042),ivory,paint,number);
 panel(8,12,(a,b)=>nose(.258+.041*b,.25+.302*(a-.5),.005),ivory,paint,crest);
 hull([[-2.248,.381,.067,.064],[-1.988,.396,.149,.137],[-1.411,.447,.249,.247],[-.947,.493,.28,.307],[-.665,.535,.284,.365],[-.496,.579,.259,.338],[-.41,.596,.241,.296],[-.392,.592,.179,.208]],scarlet,paint,.794,36);
 // Air scoop and its rolled carbon lip behind the driver's head.
 hull([[-1.816,.578,.021,.025],[-1.331,.722,.041,.062],[-.772,.873,.099,.101],[-.542,.902,.144,.118],[-.404,.896,.144,.108],[-.377,.891,.121,.093]],scarlet);
 hull([[-.378,.891,.117,.089],[-.374,.891,.094,.069],[-.398,.891,.001,.001]],black,weave);
 panel(7,1,(u,v)=>[-2.046+u*1.578,.506+.091*u+.34*u*v+.167*v,0],scarlet);
 for(const s of [-1,1]){
   const shoulder=hull([[-2.097,.31,.051,.073,.106*s],[-1.638,.336,.128,.126,.184*s],[-1.293,.351,.15,.155,.224*s],[-1.062,.351,.221,.172,.308*s],[-.781,.35,.284,.198,.376*s],[-.502,.365,.32,.216,.407*s],[-.198,.373,.33,.23,.431*s],[.136,.378,.331,.223,.442*s],[.377,.392,.303,.206,.449*s],[.561,.422,.261,.152,.44*s],[.644,.454,.24,.103,.438*s],[.669,.489,.158,.051,.42*s],[.655,.498,.05,.012,.419*s]],scarlet,paint,.55,40);
   // White sweep around the intake blends into a narrow tail flash.
   panel(26,5,(u,v)=>{
     const f=.269-.177*u+.061*v*u-.053*v;
     return shoulder(.118+.747*u,s>0?f:.5-f,.003)
   },ivory);
   panel(21,8,(u,v)=>{
     const f=.006+.054*(.5-v);
     return shoulder(.344+.393*(s>0?u:1-u),s>0?f:.5-f,.0035)
   },ivory,paint,crest);
   for(let j=0;j<9;j++){
     const k=.306+.021*j;
     panel(2,6,(u,v)=>{
       const f=.16+v*.073;
       return shoulder(k+.008*u+.012*v,s>0?f:.5-f,.003)
     },wine,weave)
   }
   // Sidepod inlets under the upper surface. A dark, recessed leading edge.
   hull([[.54,.365,.162,.09,.461*s],[.638,.408,.193,.076,.459*s],[.677,.436,.177,.064,.457*s],[.693,.439,.154,.05,.456*s],[.697,.439,.001,.001,.456*s]],black,weave,.63);
   tube([-.326,.616,s*.246],[.349,.603,s*.288],.054,red,paint);
   tube([.416,.574,.27*s],[.483,.645,.518*s],.012);
   hull([[.427,.664,.029,.02,.542*s],[.451,.664,.082,.039,.542*s],[.498,.666,.088,.04,.542*s],[.541,.662,.066,.03,.542*s],[.557,.662,.001,.001,.542*s]],scarlet,paint,.55,14);
   hull([[.43,.663,.075,.028,.542*s],[.424,.663,.07,.025,.542*s],[.421,.663,.001,.001,.542*s]],0x647a87,alloy,.61,16);
   tube([-.411,.621,s*.225],[-.494,.846,s*.29],.032,carbon);
   // A curved rollover hoop, supported by a single forward strut.
   panel(32,10,(u,v)=>{
     const a=u*(PI*.5+.351)-.351,r=.31+.027*cos(v*tau);
     return [-.264+.675*sin(a)+.027*sin(a)*cos(v*tau),.853+.007*sin(a)+.026*sin(v*tau),s*r*cos(a)]
   },carbon,weave,null,true);
   box(-.127,.328,.289*s,.508,.435,.06,0x1d161a);
   tube([-.358,.658,.113*s],[-.24,.413,.078*s],.027,wine,paint)
 }
 tube([.401,.844,0],[.474,.617,0],.022,carbon);
 box(-.365,.484,0,.133,.426,.48,black);
 box(-.359,.715,0,.074,.171,.231,black);
 box(-.054,.357,0,.529,.145,.469,black);
 tube([.352,.385,0],[.086,.562,0],.03,black);
 box(.135,.559,0,.082,.182,.292,black);
 box(.092,.566,0,.009,.094,.131,0x0a1b23);
 // Idle display, in neutral. Read it from the seat, looking along +X.
 panel(1,1,(u,v)=>[.086,.607-.014*v,.106*(u-.5)],0xf7f6ee,glow,crest);
 box(.086,.587,0,.001,.0016,.122,0x6892a9,glow);
 box(.086,.554,-.041,.002,.038,.005,0x40ffad,glow);
 box(.086,.554,-.017,.002,.038,.005,0x40ffad,glow);
 tube([.086,.571,-.041],[.086,.537,-.017],.0027,0x40ffad,glow);
 for(const z of [.01,.042])for(const s of [-1,1]){
   box(.086,.554,z+s*.011,.002,.036,.004,ivory,glow);
   box(.086,.554+s*.016,z,.002,.004,.022,ivory,glow)
 }
 for(const s of [-1,1]){
   tube([.113,.449,.153*s],[.105,.648,.155*s],.026,carbon);
   for(let j=0;j<3;j++){
     const y=.598-.04*j;
     hull([[.096,y,.015,.015,.104*s],[.086,y,.015,.015,.104*s],[.084,y,.011,.011,.104*s]],rim,alloy,1,12);
     hull([[.087,y,.011,.011,.104*s],[.08,y,.011,.011,.104*s],[.078,y,.007,.007,.104*s],[.078,y,.0001,.0001,.104*s]],[0xe94327,ivory,0x327bdd][j],paint,1,12)
   }
   hull([[.094,.504,.017,.017,.051*s],[.077,.504,.017,.017,.051*s],[.076,.504,.0001,.0001,.051*s]],rim,alloy,1,12);
   box(.075,.504,.051*s,.004,.024,.003,ivory,glow);
   for(const x of [-.174,.028]){
     const z=s*(.266+.063*x);
     tube([x,.65,z],[x,.67,z],.008,rim,alloy);
     panel(1,8,(a,b)=>[x+.008*a*cos(b*tau),.67,z+.008*a*sin(b*tau)],rim,alloy,null,true);
     box(x,.671,z,.008,.001,.002,black)
   }
 }
 for(let i=0;i<11;i++)box(.085,.631,-.095+i*.019,.007,.009,.014,i<4?0x36e7a1:i<8?0xff4c2a:0x529aea,glow)
}

// Build between treads so the open-wheel car never loads on Ocean Drive.
export function* formula(T,root,light){
 const car=shell(T);
 wheels(car);yield;
 fuselage(car);aero(car);yield;
 const g=car.complete();
 const body=new T.Mesh(g,racePaint(T,transfers(T),light));
 body.name='Fastlane 31';
 body.position.set(pit.x,0,pit.z);body.rotation.y=pit.yaw;
 root.add(body);
 const sign=new T.PlaneGeometry(3.293,.439);
 const uv=sign.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setY(i,(1-uv.getY(i))*68/192);
 const word=new T.Mesh(sign,new T.MeshBasicMaterial({map:body.material.uniforms.ink.value,color:ivory}));
 word.material.onBeforeCompile=s=>{
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',
     'diffuseColor.rgb=mix(vec3(.483,.005,.023),diffuseColor.rgb*2.,texture2D(map,vMapUv).r);')
 };
 word.position.set(6.055,1.824,-9.514);word.rotation.y=-PI/2;root.add(word);
 return body
}
