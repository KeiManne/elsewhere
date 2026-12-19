import {streetFace,hairline,hasRoots,helix} from './portFaces.js';
import {print} from './placements.js';
// The port's night driver faces -Z. Each joint owns one vertex-coloured
// mesh so the shoe panels, embroidery and hair move without extra draws.
export function figure(T,guest=null,port=false){
 const {sin,cos}=Math,turn=2*Math.PI;
 const skin=guest?.skin??0xb8754c,cheek=new T.Color(skin).multiplyScalar(1.12),hair=guest?.hair??0x17111a,gold=0xffbd47;
 const cream=0xffeed2;
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.82});
 // Wrap warm light onto the shadow side of exposed skin. Keep the
 // highlight narrow on hair, broader on cloth and soft on the cheeks.
 if(guest?.portrait)cloth.defines={STUDIO_CAST:1};
 cloth.onBeforeCompile=s=>{
   // Keep the weave glued to each limb. The dye test runs per vertex,
   // leaving the hands, eyes, hardware and jewellery smooth.
   s.uniforms.fibreDye={value:new T.Color(guest?.top??guest?.trim??0x222223)};
   s.vertexShader='uniform vec3 fibreDye;varying vec3 weftUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec3 dyeDelta=normalize(color.rgb+.0001)-normalize(fibreDye+.0001);
     weftUV=vec3(position.x+.67*position.z,position.y-.23*position.z,
       1.-smoothstep(.011,.06,dot(dyeDelta,dyeDelta)));
   `);
   s.fragmentShader='varying vec3 weftUV;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 weftGrid=vec2(weftUV.x+.27*weftUV.y,weftUV.y-.19*weftUV.x)*vec2(271.,384.);
     vec2 weftFade=1.-smoothstep(vec2(.24),vec2(.71),fwidth(weftGrid));
     vec2 weftRibs=cos(6.2831853*weftGrid)*weftFade;
     float weftGrain=(weftRibs.x+.62*weftRibs.y)*weftUV.z;
     diffuseColor.rgb*=1.+.082*weftGrain;
   `).replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float flesh=smoothstep(.059,.204,vColor.r)*smoothstep(.038,.15,vColor.g-vColor.b)*smoothstep(.041,.15,vColor.r-vColor.g);
     roughnessFactor=mix(roughnessFactor,.633,flesh)-.052*weftGrain;
   `).replace('#include <opaque_fragment>',`
     float grazing=max(0.,1.-abs(dot(normal,normalize(vViewPosition))));
     outgoingLight+=pow(grazing,3.)*(vec3(.016,.022,.031)+flesh*vec3(.19,.048,.017)+weftUV.z*sqrt(max(diffuseColor.rgb,vec3(0.)))*.126);
     outgoingLight+=diffuseColor.rgb*vec3(.114,.049,.032)*flesh;
     #include <opaque_fragment>
   `)
 };
 const neighbour=!!guest?.cast;
 const close=guest?.local==='ren'||guest?.local==='clerk'||guest?.local==='phil'||guest?.local==='milo';
 const ball=new T.SphereGeometry(1,close?16:guest?10:13,close?11:guest?7:9),cube=new T.BoxGeometry();
 const batches=new Map(),d=new T.Object3D(),v=new T.Vector3(),colour=new T.Color();
 function joint(parent,x=0,y=0,z=0){
   const g=new T.Group();g.position.set(x,y,z);parent?.add(g);
   batches.set(g,{p:[],c:[],index:[]});return g
 }
 function solid(parent,geometry,tint,x,y,z,w,h,b,roll=0,pitch=0,yaw=0){
   const {p,c,index}=batches.get(parent),start=p.length/3;
   d.position.set(x,y,z);d.rotation.set(pitch,yaw,roll);d.scale.set(w,h,b);d.updateMatrix();
   colour.set(tint);
   const a=geometry.attributes.position;
   for(let i=0;i<a.count;i++){
     v.fromBufferAttribute(a,i).applyMatrix4(d.matrix);
     p.push(v.x,v.y,v.z);c.push(colour.r,colour.g,colour.b)
   }
   for(const n of geometry.index.array)index.push(n+start)
 }
 const oval=(j,...a)=>solid(j,ball,...a),box=(j,...a)=>solid(j,cube,...a);
 // Cross sections run from crown to hem. Split a seam with a pair
 // of adjacent rings to keep the ribbing clean under street lights.
 function cut(node,dye,rows,fold=0,n=guest?12:22){
   const {p,c,index}=batches.get(node);
   for(let i=0;i<rows.length;i++){
     const [y,w,b,z=0,x=0,tint=dye]=rows[i],start=p.length/3;
     colour.set(tint);
     for(let j=0;j<n;j++){
       const a=turn*j/n,crimp=1+fold*(sin(a*5+i*.55)+sin(a*8-i*.9)*.65);
       p.push(x+sin(a)*w*crimp,y,z+cos(a)*b*crimp);
       const value=.9+2*(crimp-1);
       c.push(value*colour.r,value*colour.g,value*colour.b);
       if(!i)continue;
       const k=start+j,l=start+(j+1)%n;
       index.push(k-n,k,l,k-n,l,l-n)
     }
   }
 }
 const root=joint(),pelvis=joint(root),body=joint(root,0,.95),head=joint(body,0,.629,-.02);
 // The night shift, the beach crowd and the driver share a skeleton but
 // have different necklines, shoulder widths and clothing silhouettes.
 const slim=guest?.slim,suit=guest?.fit==='suit',orlov=guest?.local==='boris',ren=guest?.local==='ren';
 // A separate profile through the brow, cheeks, mouth and jaw catches side light.
 const shades=guest?.shades,style=guest?.style;
 head.scale.set(slim?.84:.91,.934,.95);
 if(port){
   head.scale.set(slim?.869:.93,.91,.89);
   head.position.set(0,ren?.677:.656,-.035)
   if(orlov&&guest.cast){head.scale.multiplyScalar(.969);head.position.y=.674}
 }
 if(port&&!neighbour)cut(head,skin,[
   [.247,.027,.036,.012],[.234,.079,.085,.01],[.199,.103,.114,.004],[.17,.109,.122],
   [.151,.11,.126,-.003],[.138,.11,.127,-.004],[.128,.109,.123,-.004],
   [.117,.108,.119,-.005],[.106,.109,.119,-.005],[.092,.11,.122,-.005],
   [.078,.108,.119,-.009],[.068,.102,.115,-.011],[.057,.098,.111,-.013],
   [.048,.095,.108,-.018],[.037,.093,.103,-.021],[.03,.091,.091,-.031],
   [.017,slim?.076:.084,.086,-.039],[.006,slim?.057:.072,.078,-.043],
   [-.006,.048,.063,-.057],[-.011,.032,.047,-.066],[-.013,.002,.003,-.071]
 ],0,36);
 else if(!neighbour)cut(head,skin,[[.241,.028,.031],[.218,.093,.103],[.18,.107,.119],[.142,.11,.124,-.004],[.117,.108,.117,-.004],[.093,.11,.122,-.005],[.071,.102,.115,-.011],[.047,.095,.108,-.018],[.027,.09,.09,-.032],[.006,slim?.057:.072,.078,-.041],[-.009,.042,.059,-.06],[-.011,.001,.001,-.06]]);
 // Sculpt the eye sockets and cheekbones into the face. Dye the plane
 // under the chin more darkly, where the neck gets very little sky.
 if(port&&!neighbour){
   const {p,c}=batches.get(head);
   const bell=x=>Math.exp(-x*x);
   for(let k=0;k<p.length;k+=3){
     const x=Math.abs(p[k]),y=p[k+1],front=Math.max(0,-p[k+2]*8);
     const eye=bell((x-.048)/.039)*bell((y-.117)/.017)*front;
     const cheek=bell((x-.066)/.035)*bell((y-.088)/.022)*front;
     const lip=bell((y-.047)/.013)*front*bell(x/.055);
     const brow=bell((x-.048)/.043)*bell((y-.144)/.012)*front;
     const temple=bell((x-.097)/.023)*bell((y-.136)/.028)*front;
     const fold=bell((x-.019-(.076-y)*.54)/.009)*bell((y-.061)/.017)*front;
     p[k+2]+=.008*eye-.006*cheek-.004*lip-.003*brow+.002*fold;
     p[k]*=1-(slim?.076:.036)*bell((y-.038)/.044);
     const brim=style==='cap'?.48*front*bell((y-.165)/.049):0;
     const beard=guest?.local==='clerk'?.26*bell((y-.014)/.027)+.16*bell((y-.058)/.019)*front:0;
     const value=1-.37*eye-.38*bell(y/.018)-.13*lip-.19*temple-.09*fold+.088*brow-brim-beard;
     c[k]*=value+.108*cheek;c[k+1]*=value-.092*cheek;c[k+2]*=value-.047*cheek;
     if(orlov){
       // A cropped, greying beard follows the actual jaw. Keep the
       // skin visible below the lip and pick up the light at the chin.
       const edge=.019+.064*Math.min(1,(x/.108)**2)+.003*sin(k*43);
       const fade=Math.max(0,Math.min(1,(edge-y)*91))*Math.min(1,front+.61);
       const salt=(.79+.31*sin(x*675+y*389))*(y<.015?1.3:1);
       for(let i=0;i<3;i++)c[k+i]+=([.075,.055,.054][i]*salt-c[k+i])*fade
     }
   }
 }
 if(neighbour&&style!=='bald'&&!guest.crown)hairline(T,batches.get(head),hair,ren?'parted':orlov?'brushed':style,hasRoots(guest));
 else if(style!=='bald'&&!guest?.crown)cut(head,hair,[[.274,.001,.001,.018],[.263,.078,.084,.015],[.236,.104,.11,.01],[.19,.114,.127,.007],[.167,.116,.112,.029],[.129,.113,.092,.049],[.073,.099,.077,.056],[.035,.071,.042,.067],[.025,.049,.025,.064]],.012);
 const hilite=new T.Color(hair).lerp(new T.Color(0x966754),.058);
 if(!guest){
   // A ribbed, double-folded black beanie, pulled lower at the nape.
   cut(head,0x141318,[[.302,.001,.001,.012],[.299,.047,.056,.011],[.282,.086,.097,.006],[.244,.116,.128,.008],[.201,.125,.141,.009],[.173,.125,.141,.009],[.165,.109,.131,.009]],.006,40);
   const knit=batches.get(head),n=112;
   for(const [j,[y,r]] of [[.218,.995],[.216,1.017],[.212,1.026],[.165,1.028],[.16,1],[.159,.91]].entries()){
     const k=knit.p.length/3;
     for(let i=0;i<n;i++){
       const a=turn*i/n,m=(i%2?1:.988)*r;
       knit.p.push(.125*m*sin(a),y-.023*cos(a),.008+.141*m*cos(a));
       const v=i%2?.012:.006;
       knit.c.push(v*.89,v*.94,v*1.14);
       if(j){const u=k+i,v=k+(i+1)%n;knit.index.push(u-n,u,v,u-n,v,v-n)}
     }
   }
 }else if(style==='curl'){
   const count=22;
   for(let i=0;i<count;i++){
     const a=i*2.4,r=Math.sqrt((i+.35)/count),vol=.056;
     oval(head,i%4?hair:hilite,.096*r*sin(a),.268-.083*r*r,.106*r*cos(a)+.012,vol,.038,vol)
   }
 }else if(guest?.local==='clerk'||style==='cap'){
   // The short cap sits above the ears. Give the bill a dark underside,
   // stitched edge and a seam through the six worn panels.
   const shop=guest.local==='clerk',dye=shop?0x6e2722:guest.top,dark=shop?0x471b19:new T.Color(dye).multiplyScalar(.47);
   const panels=[[.286,.003,.004],[.281,.053,.064],[.263,.091,.098],[.235,.111,.121],[.181,.121,.139],[.172,.122,.14,0,0,dark],[.167,.117,.131]];
   cut(head,dye,panels,.008,36);
   const arc=[];
   for(let j=0;j<=14;j++){
     const x=(j-7)/7;
     arc.push([x*.113,.18-.021*x*x,-.128-.097*Math.sqrt(1-x*x)])
   }
   solid(head,new T.TubeGeometry(new T.CatmullRomCurve3(arc.map(p=>new T.Vector3(...p))),18,.0024,5),guest.trim,0,0,0,1,1,1);
   oval(head,dark,0,.171,-.137,.112,.01,.09);
   oval(head,shop?0x842920:dye,0,.176,-.137,.113,.012,.091);
   oval(head,dark,0,.286,0,.012,.007,.012);
   if(!shop)for(let j=0;j<6;j++){
     const a=j*turn/6;
     const points=panels.slice(0,5).map(([y,w,b])=>new T.Vector3((w+.001)*sin(a),y,(b+.001)*cos(a)));
     solid(head,new T.TubeGeometry(new T.CatmullRomCurve3(points),9,.00135,4),dark,0,0,0,1,1,1)
   }
   for(const s of [-1,1]){
     if(!neighbour)for(let i=0;i<9;i++){
       const n=i/8;
       oval(head,hair,s*(.002+n*.033),.065-.006*n,-.132+n*.009,.006,.004+.002*sin(n*6),.004,-s*n*.42);
       oval(head,hair,s*(.098+n*.012),.11+.039*n,-.034+n*.014,.013,.022,.013)
     }
     if(shop)box(head,guest.trim,.009*s,.218,-.128,.009,.045,.007,-s*.46,-.36)
   }
   if(!shop&&guest.local!=='counter')box(head,cream,0,.232,-.127,.046,.041,.007,.24)
 }else if(style==='bun'||style==='bob'){
   if(style==='bun'&&port&&!hasRoots(guest)){
     const coil=new T.Color(hair).lerp(new T.Color(0xb66a38),.09);
     for(let i=0;i<16;i++){
       const u=turn*i/16;
       oval(head,i%4?hair:coil,.055*cos(u),.273+.026*sin(u),.086+.053*sin(u),.029,.055,.034,-.65*cos(u),.66*sin(u))
     }
     oval(head,0x392126,0,.239,.072,.077,.012,.085)
   }else if(style==='bun'&&!port){
     oval(head,hair,0,.293,.09,.085,.075,.088);
     oval(head,guest.trim,0,.259,.078,.076,.017,.084)
   }
   if(!neighbour)for(const s of [-1,1])for(let i=0;i<6;i++){
     const u=i/5,a=u*2;
     oval(head,i%3?hair:hilite,s*.105*cos(a),.14+.041*u,.007+.096*sin(a),.027,.09+(style==='bob'?.128:0),.041,s*.17,.13)
   }
   if(port&&!neighbour){
     for(const s of [-1,1])for(let i=0;i<5;i++){
       oval(head,i%2?hair:hilite,s*(.056+.008*i),.218-.009*i,-.081+.013*i,.067,.027,.037,-s*(.49+i*.07),-.37)
     }
     for(const s of [-1,1])oval(head,hair,.103*s,.117,-.046,.011,.059,.013,-s*.085,-.25)
   }else if(!neighbour)oval(head,hair,-.039,.226,-.089,.085,.038,.042,.45)
 }else if(orlov&&!neighbour){
   const ash=0x8a7c70;
   // Short brushed waves with grey at the part, clear of the brow.
   for(let j=0;j<33;j++){
     const a=j/32,u=sin(Math.PI*a);
     oval(head,j%6===0?0x615247:j%2?hilite:hair,.182*a-.094,.189+.046*u+.003*sin(j*2.75),-.058+.029*(a-.4)**2,.012,.013+u*.008,.055+.009*u,-.618+.095*u,-.172-.084*u,.25-.4*a)
   }
   for(const s of [-1,1])for(let j=0;j<11;j++){
     const u=j/10;
     oval(head,j%3?0x695449:ash,(.101+.007*u)*s,.116+u*.075,-.049+.016*u,.007,.021,.015+u*.035,.075*s,-.23,s*(.39-u*.24))
   }
 }else if(neighbour&&!orlov&&style==='wave'){
   const grey=guest.local===9?0x89796a:hair;
   for(const s of [-1,1])for(let i=0;i<10;i++){
     const t=i/9;
     oval(head,i%3?hair:grey,s*(.108-.009*t),.127+.061*t,-.013-.047*t,.005,.023,.007,s*.18,-.51)
   }
 }else if(!neighbour&&style==='wave'){
   for(let i=0;i<8;i++)oval(head,i%3?hair:hilite,-.033+i*.008,.245+sin(i*.43)*.013,-.089+i*.021,.111,.04,.047,.22-.034*i)
 }
 const lip=slim?0x963932:0x71342f;
 if(port&&!neighbour){
   cut(head,skin,[[.147,.008,.009,-.111],[.119,.009,.012,-.121],[.093,.011,.012,-.133],[.084,.016,.016,-.138],[.079,.016,.012,-.136],[.074,.009,.007,-.127,0,new T.Color(skin).multiplyScalar(.59)]],0,12);
   for(const s of [-1,1]){
     oval(head,skin,s*.012,.082,-.132,.009,.007,.011);
     oval(head,0x44211c,s*.011,.078,-.14,.004,.002,.003)
   }
 }else if(!neighbour){
   oval(head,cheek,0,.087,-.134,.018,.015,.017);
   oval(head,skin,0,.112,-.126,.012,.034,.014,0,-.31)
 }
 if(guest&&!neighbour){
   oval(head,lip,0,.052,-.126,.03,.004,.005);
   oval(head,lip,0,.045,-.125,.023,.005,.006);
   const mouth=joint(head,0,.049,-.129);
   oval(mouth,0x36191a,0,-.004,0,.024,.008,.003);
   oval(mouth,0xd6aa8b,0,.001,-.002,.018,.0022,.002);
   oval(mouth,lip,0,-.011,.001,.021,.0028,.003);
   mouth.visible=false;
   head.talk=level=>{
     mouth.visible=level>.06;
     mouth.scale.set(1.07-.24*level,level,1)
   }
   if(suit&&!orlov&&!ren)oval(head,hair,0,.012,-.117,.035,.014,.008)
 }else if(!guest){
   // Moustache, lower lip, and the short beard along the jaw.
   oval(head,lip,0,.044,-.126,.035,.009,.005);
   oval(head,0x471e19,0,.048,-.128,.035,.008,.005);
   if(!port)oval(head,0xffebd0,0,.05,-.13,.032,.0058,.004);
   oval(head,hair,0,.024,-.123,.012,.005,.004);
   cut(head,hair,[[.012,.074,.08,-.042],[.006,.074,.082,-.043],[-.01,.055,.067,-.058],[-.016,.034,.049,-.066],[-.017,.001,.001,-.065]],.019);
   const rim=new T.TorusGeometry(.041,.0024,7,36),wire=0x302820;
   const line=(points,r,c=wire)=>solid(head,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),12,r,6),c,0,0,0,1,1,1);
   line([[-.012,.13,-.143],[0,.134,-.145],[.012,.13,-.143]],.0027);
   for(const s of [-1,1]){
     oval(head,hair,.102*s,.14,-.011,.012,.04,.026);
     line([[.003*s,.068,-.131],[.023*s,.067,-.13],[.038*s,.064,-.122],[.046*s,.056,-.116]],.0049,hair);
     if(port){
       line([[0,.047,-.134],[.018*s,.0475,-.133],[.032*s,.052,-.125]],.0026,0xeed1ac);
       line([[.023*s,.063,-.131],[.042*s,.057,-.124],[.049*s,.039,-.115],[.042*s,.014,-.114]],.0045,0x342021);
       line([[.032*s,.003,-.119],[.061*s,.014,-.101],[.083*s,.034,-.069],[.1*s,.084,-.027]],.008,0x2c1a1c)
     }else line([[.012*s,.047,-.132],[.026*s,.049,-.129],[.035*s,.054,-.12]],.0037,0xffebd0);
     line([[.013*s,.153,-.122],[.039*s,.159,-.119],[.062*s,.155,-.104],[.074*s,.15,-.093]],.0052,hair);
     // The temples connect the hinges to the curve behind each ear.
     solid(head,rim,wire,.049*s,.117,-.131,1,.968,1,0,0,-s*.29);
     line([[.087*s,.124,-.119],[.1*s,.122,-.111],[.115*s,.123,-.018],[.116*s,.117,.016],[.113*s,.097,.027]],.0027);
     oval(head,0xa37746,.093*s,.123,-.116,.004,.0035,.004)
   }
   solid(head,new T.TorusGeometry(.0135,.0036,7,24),gold,.12,.057,-.012,1,1,1,.07,0,.84)
 }
 const eyes=shades?null:joint(head,0,.121);
 if(shades)box(head,gold,0,.128,-.144,.038,.005,.006);
 for(const s of [-1,1]){
   const x=s*.047;
   if(!guest?.crown&&!guest?.portrait&&!ren){
     if(neighbour){
       helix(batches.get(head),s,new T.Color(skin),.1,.035,guest.face)
     }else{
       oval(head,skin,s*.109,.098,.002,.019,.036,.026);
       oval(head,cheek,s*.121,.1,-.008,.009,.022,.013)
     }
   }
   if(slim&&port&&!guest?.portrait){
     solid(head,new T.TorusGeometry(.021,.00155,6,24),0xdbab64,.113*s,.05,-.005,1,1,1,0,0,s*.93)
   }else if(slim&&!guest?.portrait)oval(head,gold,s*.119,.062,-.01,.009,.013,.01);
   if(!neighbour&&(guest?.local===1||guest?.local===6)){
     oval(head,hair,s*.017,.062,-.126,.022,.005,.008,-s*.145);
     oval(head,hair,s*.041,.015,-.106,.031,.016,.014,-s*.12,0,-s*.38);
     oval(head,hair,s*.079,.034,-.074,.017,.026,.045,.27*s,.35,-s*.681)
   }
   if(neighbour){
     if(shades){
       const frame=0x48312b;
       oval(head,frame,x,.123,-.135,.048,.029,.008,.12*s,0,-.27*s);
       oval(head,0x171725,x,.122,-.138,.045,.027,.008,.12*s,0,-.27*s);
       oval(head,0x574d58,x,.134,-.145,.03,.003,.001,.03*s,0,-.27*s);
       box(head,gold,s*.099,.132,-.114,.011,.008,.012);
       box(head,frame,s*.109,.13,-.057,.006,.01,.123,0,0,s*.14)
     }
     continue
   }
   if(guest&&style!=='bald')oval(head,hair,x,.149,-.115,.032,.005,.004,.123*s,0,-.41*s);
   if(slim)oval(head,lip,.024*s,.053,-.124,.012,.0025,.004,.22*s);
   if(port&&!shades){
     const lid=new T.Color(skin).multiplyScalar(.71);
     oval(head,lid,x,.131,-.111,.029,.006,.005,.077*s,0,-s*.426);
     oval(head,cheek,x,.105,-.111,.024,.003,.004,.095*s,0,-s*.426)
   }
   if(shades){
     oval(head,gold,x,.12,-.127,.049,.028,.008,.08*s,0,-.39*s);
     oval(head,0x211a29,x,.12,-.13,.046,.025,.008,.08*s,0,-.39*s);
     oval(head,0xc97847,x,.132,-.136,.026,.0025,.002,0,0,-.39*s);
     box(head,gold,s*.109,.123,-.052,.007,.009,.12,0,0,-.14*s)
   }else if(!guest){
     oval(eyes,hair,x,0,-.111,.022,.009,.006,-s*.08,0,-s*.43);
     oval(eyes,0xffe6d2,x,-.002,-.112,.02,.007,.006,-s*.08,0,-s*.43);
     oval(eyes,0x2e1b18,x*.94,-.002,-.118,.008,.008,.006);
     oval(eyes,cream,x*.94-.003,.001,-.123,.002,.002,.002)
   }else{
     oval(eyes,hair,x,.002,-.114,.025,.009,.005,.05*s,0,-.46*s);
     oval(eyes,0xf0cba9,x,-.001,-.115,.022,.007,.006,.05*s,0,-.46*s);
     oval(eyes,0x221423,x*.941,0,-.121,.008,.0075,.006);
     oval(eyes,cream,x*.94-.002,.003,-.127,.002,.002,.002)
   }
   if(suit&&!ren){
     for(let i=0;i<6;i++){
       const u=i/5;
       oval(head,i%3?hair:hilite,s*(.007+.036*u),.063-.01*u*u,-.128+.014*u*u,.008,.004+.003*u,.004,-s*u*.38)
     }
   }
 }
 if(neighbour)streetFace(T,guest,head,eyes);
 function finish(materialFor){
   for(const [parent,{p,c,index}] of batches){
     if(!p.length)continue;
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute(p,3));
     g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(index);g.computeVertexNormals();
     const material=materialFor?.(parent)||cloth;
     if(material.bumpMap){
       const uv=new Float32Array(p.length*2/3);
       for(let k=0,i=0;k<p.length;k+=3){
         uv[i++]=(p[k]+p[k+2]*.79)*5.5;
         uv[i++]=(p[k+1]-p[k+2]*.62)*5.5
       }
       g.setAttribute('uv',new T.BufferAttribute(uv,2))
     }
     const mesh=new T.Mesh(g,material);
     mesh.castShadow=mesh.receiveShadow=true;
     parent.add(mesh)
   }
   batches.clear();ball.dispose();cube.dispose();
 }
 return {root,pelvis,body,head,eyes,skin,cloth,cheek,gold,cream,slim,suit,batches,joint,solid,box,oval,cut,finish}
}
// Shoulders and throat share a material with the arms and head.
// Pin the sleeve up at the shoulder and the neck down at the collar.
function sew(T,body,head,limbs){
 const clamp=t=>Math.max(0,Math.min(1,t));
 const shirt=body.children.find(o=>o.isMesh).material;
 // Sew the top of the sleeve into the armhole. The underarm travels
 // with the arm. The upper seam stays on the torso when he lifts.
 const arms=limbs.map(({arm,s})=>{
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
 shirt.defines={...shirt.defines,SEWN:1};
 const layer=shirt.onBeforeCompile;
 shirt.onBeforeCompile=function(program){
   layer.call(this,program);
   program.uniforms.cuffLeft={value:arms[0]};
   program.uniforms.cuffRight={value:arms[1]};
   program.uniforms.throat={value:head.quaternion};
   program.uniforms.pivot={value:head.position};
   program.vertexShader=`
     attribute float seam;
     uniform vec4 cuffLeft, cuffRight, throat;
     uniform vec3 pivot;
     vec3 untwist(vec3 p,vec4 q){
       return p+2.*cross(q.xyz,cross(q.xyz,p)-q.w*p);
     }
   `+program.vertexShader.replace('#include <beginnormal_vertex>',`
     #include <beginnormal_vertex>
     vec4 swing=seam<0.?cuffLeft:cuffRight;
     vec4 unroll=normalize(mix(vec4(0.,0.,0.,1.),swing.w<0.?-swing:swing,abs(seam)));
     // The wrist, legs and head all have local origins. Only the
     // neck reaches above 64 cm in its own (torso) coordinates.
     bool neck=position.y>.643;
     if(neck)unroll=normalize(mix(vec4(0.,0.,0.,1.),vec4(-throat.xyz,throat.w),smoothstep(.643,.763,position.y)));
     objectNormal=untwist(objectNormal,unroll);
   `).replace('#include <begin_vertex>',`
     #include <begin_vertex>
     transformed=neck?untwist(position-pivot,unroll)+pivot:untwist(position,unroll);
   `);
 }
}
export function cityHero(T,reduced,guest=null){
 const {sin,cos,PI,max,min,hypot,atan2,acos,exp,abs}=Math,turn=2*PI;
 const clamp=n=>max(0,min(1,n));
 const port=!guest||guest.local!=null,ren=guest?.local==='ren',zia=guest?.local===0,clerk=guest?.local==='clerk';
 const {root,pelvis,body,head,eyes,skin,cloth,cheek,gold,cream,slim,suit,batches,joint,solid,box,oval,cut,finish}=figure(T,guest,port);
 if(port){
   // Keep a little air between sleeve and body when the arms hang loose.
   body.scale.x=guest?.956:.932;
   pelvis.scale.x=guest?.932:.972
 }
 const ink=0x171628,leather=guest?0x1c2027:0x313439,deep=0x0c0e13,orange=0xe25b31,denim=guest?.jean??0x354156;
 // Bias the cloth across each joint. Rows define height, radii, depth,
 // inward offset, slope and dye. The slant changes where the fabric bunches.
 function drape(joint,s,dye,rows,grain=.019){
   const pressed=guest?.workshirt;
   const folds=pressed||guest?.cast&&!suit&&!ren&&(joint===body||guest.portrait&&joint.parent===body);
   const {p,c,index}=batches.get(joint),first=p.length/3,n=pressed?42:folds?32:24;
   if(folds){
     const cut=[rows[0]];
     for(let k=1;k<rows.length;k++){
       const a=rows[k-1],b=rows[k],steps=Math.ceil((a[0]-b[0])/(pressed?.0105:.016));
       for(let j=1;j<steps;j++)cut.push(Array.from({length:6},(_,i)=>(a[i]||0)*(1-j/steps)+(b[i]||0)*j/steps));
       cut.push(b)
     }
     rows=cut
   }
   cut(joint,dye,rows.map(([y,w,b,z,x=0,,t])=>[y,w,b,z,s*x,t]),0,n);
   for(let i=0;i<rows.length;i++){
     const [y,w,b,,,slope=0]=rows[i];
     for(let h=0;h<n;h++){
       const k=3*(first+i*n+h),a=turn*h/n,u=sin(a)*s,v=cos(a);
       const wrinkle=sin(5*a+y*11)+.57*cos(7*a+y*28+.8*s)+.34*sin(3*a-y*39);
       // Close indoor shots resolve the tension between the cuff and
       // shoulder. Pleats change direction where the shirt is tucked in.
       let gather=0;
       if(folds){
         const hem=joint===body?clamp((.46-y)*3.61):clamp((.041-y)*7.67);
         const pull=sin(4*a+3.18*y+s)+.49*cos(3*a+s*1.57);
         gather=hem*(.74*sin(67*y+3.4*pull+.39*s)+.26*sin(124*y+7.03*pull))+.58*sin(8*a+4.3*pull-9.74*y)
         if(!pressed)gather*=.52+.329*hem
       }
       const delta=grain*wrinkle+.043*gather;
       p[k]+=s*u*w*delta;
       p[k+1]+=slope*(.71*u+.46*v+.15*sin(2*a));
       p[k+2]+=v*b*delta;
       // Leave the top of the open shirt behind the base of the neck.
       if(joint===body&&guest?.fit==='blouse'&&v<0){
         p[k+2]+=.041*clamp((y-.526)/.084)*clamp((.103-abs(p[k]))/.046)
       }
       const fade=.98+.081*wrinkle+.028*cos(13*a+y*37)+.126*gather-.112*max(0,-gather);
       for(let q=k;q<k+3;q++)c[q]*=fade
     }
   }
   // A raised arm rotates the sleeve cap away from the torso.
   if(joint.parent===body){
     const [y,,,z=0,x=0]=rows[0],centre=p.length/3;
     p.push(s*x,y+.0018,z);
     const tint=new T.Color(dye).multiplyScalar(.9);
     c.push(tint.r,tint.g,tint.b);
     for(let j=0;j<n;j++)index.push(centre,first+j,first+(j+1)%n)
   }
 }
 // The weftUV follows the arm. Cloth pulls along the shoulder and
 // bunches diagonally where the sleeve meets the rolled cuff.
 function linen(node,s,rows){
   const {p,c}=batches.get(node),start=p.length,n=32,sections=[rows[0]];
   for(let j=1;j<rows.length;j++){
     const a=rows[j-1],b=rows[j],count=Math.ceil((a[0]-b[0])/.009);
     for(let k=1;k<count;k++)sections.push(a.map((v,i)=>v+(b[i]-v)*k/count));
     sections.push(b)
   }
   cut(node,0xd5d0c0,sections,0,n);
   for(let j=start;j<p.length;j+=3){
     const y=p[j+1],a=turn*((j-start)/3%n)/n;
     const tucked=clamp(.52-2*y),pull=sin(3*a+1.87*s-4.6*y);
     const crease=sin(64*y+2.9*pull+s*1.8)+.29*sin(143*y-2*sin(2*a+5*y));
     const fold=.58*sin(7*a+7*y+s)+.43*sin(4*a+17*y)+tucked*crease;
     const rolled=clamp((-y-.122)*7),outer=s*sin(a);
     const tug=sin(107*y+5.7*pull+1.3*sin(2*a));
     const radius=(.00235*fold+.0033*rolled*tug)*clamp((.075-y)*19);
     p[j]+=sin(a)*radius;p[j+2]+=cos(a)*radius;
     p[j+1]+=.006*crease*rolled-.004*pull*outer;
     const tone=.81+.041*fold-.13*max(0,-outer)-.16*rolled*max(0,-tug);
     for(let k=j;k<j+3;k++)c[k]*=tone
   }
 }
 function cord(parent,tint,r,points){
   const line=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
   solid(parent,new T.TubeGeometry(line,points.length*2,r,5),tint,0,0,0,1,1,1)
 }
 const training=guest?.fit==='training',tank=training||guest?.fit==='tank',shorts=guest?.shorts;
 // Taper the neck into the base of the skull, below the jaw hinge.
 // A long cylinder here clips the cheek when the head looks back.
 const neck=new T.Color(skin).multiplyScalar(guest?.cast ? .48 : .65);
 if(ren||guest?.cast){
   // Join the underside of the jaw behind the ears and flare towards the
   // clavicles. Keep the shadow on the throat when the head turns.
   const r=slim?.045:training?.06:.054;
   const moving=ren||guest.articulated;
   const half=new T.Color(skin).multiplyScalar(moving?.73:guest.portrait?.828:.58);
   const edge=new T.Color(skin).multiplyScalar(guest.portrait?.918:.83);
   const {p,c}=batches.get(body),base=p.length;
   // Carry the nape up inside the skull. The upper
   // rings follow the head, leaving the lower ones sewn into the shirt.
   const rings=moving?[
     [.775,.012,.016,-.013,0,neck],[.759,.046,.044,-.009,0,neck],
     [.746,.057,.057,-.006,0,half],[.723,.059,.061,-.003,0,half],
     [.707,.058,.062,-.002,0,half],[.689,.056,.065,-.001,0,half],
     [.677,.054,.066,-.002,0,edge],[.663,.055,.068,-.003,0,edge],
     [.655,.056,.067,-.003,0,edge],[.647,.056,.067,-.004,0,half],
     [.633,.058,.067,-.003,0,half]
   ]:[
     [.766,r*.29,.016,-.018,0,neck],[.753,r*.68,.034,-.015,0,half],
     [.731,r*.94,.049,-.01,0,half],[.711,r,.055,-.006,0,half],
     [.693,r*.99,.06,-.003,0,half],[.669,r*.957,.062,-.001,0,half],
     [.652,r*.953,.061,-.002,0,half],[.633,r,.065,-.003,0,edge]
   ];
   cut(body,skin,[...rings,
     [.613,r*1.09,.071,-.004,0,edge],[.593,r*1.32,.08,-.007,0,edge],
     [.571,.118,.098,-.003,0,half],[.537,.156,.104,0,0,half],[.48,.149,.096]
   ],0,moving?44:28);
   for(let k=base;k<p.length;k+=3){
     const side=abs(p[k]),h=p[k+1],front=clamp(-p[k+2]*22);
     const line=side-(r*.48+(h-.605)*.279);
     const ridge=exp(-line*line*(moving?9300:13200))*front;
     const throat=exp(-side*side*7100-(h-.663)**2*4700)*front*(slim?.38:1);
     p[k+2]-=.0042*ridge+.004*throat;
     const shade=clerk?.26*clamp((h-.617)*19)*(.4+.6*front):0;
     const light=1-(guest.portrait?.125:moving?.26:.307)*front*clamp((h-.583)*16)+ridge*.192-.061*front+.076*throat-shade;
     c[k]*=light;c[k+1]*=light;c[k+2]*=light
   }
 }else cut(body,skin,port?[[.752,.071,.072,-.009,0,neck],[.669,.061,.071,-.005,0,neck],[.603,.068,.07],[.565,.128,.096],[.523,.184,.114]]:[[.75,.075,.069],[.676,.067,.072],[.615,.074,.082],[.554,.154,.112]]);
 if(guest)cut(pelvis,denim,[[.035,.182,.134],[-.038,.209,.145],[-.095,.2,.131],[-.132,.173,.106],[-.141,.113,.044],[-.146,.001,.001]]);
 if(guest){
   const {top,fit,trim}=guest;
   if(port){
     const seam=new T.Color(top).multiplyScalar(.5),fold=new T.Color(top).multiplyScalar(1.25);
     drape(body,1,top,[
       [tank?.562:.607,tank?.143:.109,tank?.101:.084,0,0,0,seam],[.56,tank?.168:.196,.112],
       [.512,tank?.172:.229,.119,-.004],[.467,tank?.181:.218,.142,-.011],
       [.405,tank?.196:.217,.154,-.011],[.36,tank?.197:.209,.148,-.009],[.324,.193,.138,0,0,.012],
       [.287,slim?.169:.196,.127,0,0,.012],[.205,slim?.157:.19,.124,0,0,.008],
       [.169,slim?.162:.199,.129,.005,0,.019],[.14,slim?.164:.196,.126,.004,0,.014,seam],
       [.121,slim?.178:.208,.135,.002,0,.011,fold],[.098,slim?.175:.197,.132,0,0,-.006],
       [.068,slim?.188:.204,.14,.003,0,-.01],[.056,.186,.137,.002,0,0,seam],
       [.043,.198,.146,.003],[.008,.186,.132,0,0,0,seam],[.006,.001,.001]
     ],.013)
   }else cut(body,top,[[.614,.077,.087],[.588,tank?.16:.188,.107],[.544,tank?.178:.243,.121],[.46,.22,.149,-.012],[.381,.215,.156,-.012],[.308,.196,.135],[.193,slim?.154:.191,.128],[.1,slim?.161:.198,.129],[.057,.185,.138],[.031,.195,.144],[suit?-.109:.006,suit?.236:.192,suit?.186:.136],[suit?-.112:.005,.001,.001]],.012);
   if(!suit){
     cut(pelvis,ink,[[.034,.185,.132],[.031,.217,.159],[-.021,.221,.16],[-.026,.204,.139]]);
     box(pelvis,gold,0,.002,-.165,.066,.036,.01);
     for(const s of [-1,1])box(pelvis,denim,.13*s,0,-.122,.019,.062,.017,0,0,-.56*s)
   }
   // Pin the two sides of each fold to the curve of the shirtfront.
   // The tiny ridge down the centre of each strip catches the key light.
   function fold(side,dye,rows){
     const {p,c,index}=batches.get(body);
     const tint=new T.Color(dye);
     for(const [j,[y,a,b,z,roll=0]] of rows.entries())for(let i=0;i<=4;i++){
       const n=p.length/3,u=i/4,x=side*(a+(b-a)*u),ridge=sin(u*PI);
       p.push(x,y+roll*u,z+1.22*x*x-.004*ridge);
       const light=.74+.27*ridge+.13*u;
       c.push(tint.r*light,tint.g*light,tint.b*light);
       if(i&&j)side===1?index.push(n-6,n-5,n,n-6,n,n-1):index.push(n-6,n,n-5,n-6,n-1,n)
     }
   }
   if(clerk||fit==='apron'){
     // The shirt collar curls under a heavy canvas apron. The cross straps
     // meet the hem at the brass snaps rather than floating off the chest.
     cut(body,clerk?0x7e221b:top,[[.629,.077,.083],[.601,.102,.096],[.584,.12,.099],[.581,.098,.083]],.007,22);
     for(const s of [-1,1]){
       cord(body,0x472926,.017,[[.086*s,clerk?.409:.423,-.169],[.104*s,.524,-.116],[.122*s,.579,-.062],[.133*s,.571,.052],[.113*s,.51,.102]]);
       if(!clerk)cord(body,0xba8163,.002,[[.087*s,.433,-.186],[.106*s,.526,-.132],[.12*s,.591,-.071]]);
       oval(body,0xc9a661,s*.09,.398,-.169,.01,.009,.004);
       if(clerk||guest?.local==='counter'){
         fold(s,clerk?0x701913:new T.Color(top).multiplyScalar(.5),[[.616,.007,.071,-.083],[.577,.019,.092,-.117],[.537,.031,.073,-.129],[.501,.046,.048,-.143]]);
         fold(s,top,[[.615,.01,.071,-.086],[.577,.021,.089,-.121],[.541,.031,.073,-.132],[.506,.045,.048,-.146]]);
         continue
       }
       cord(body,top,.023,[[.059*s,.602,-.088],[.08*s,.567,-.113],[.041*s,.512,-.135]]);
       cord(body,0xdbac74,.002,[[.058*s,.615,-.108],[.077*s,.567,-.134],[.04*s,.51,-.157]])
     }
     const front=batches.get(body);
     const row=[.42,.403,.373,.32,.25,.177,.095,.034,-.034,-.097,-.162];
     for(let k=0;k<row.length;k++){
       const a=front.p.length/3,j=row[k],r=j>.256?.121:.198;
       for(let q=0;q<=14;q++){
         const b=q/7-1,pleat=sin(14*b+7*j)+.51*cos(21*b-3*j);
         front.p.push(r*b,j+.006*(b*b-1),-.183+.75*r*r*b*b*2.03+.005*pleat);
         const dye=new T.Color(k<1?0x604e3b:clerk?0x26222a:trim).multiplyScalar(.92+.21*pleat);
         front.c.push(dye.r,dye.g,dye.b);
         const n=a+q;
         if(k&&q)front.index.push(n-16,n-15,n,n-16,n,n-1)
       }
     }
     cord(body,0x92715b,.002,[[-.183,.191,-.14],[0,.193,-.188],[.183,.191,-.14]]);
     if(clerk){
       box(body,0x4f4644,-.048,.352,-.192,.095,.036,.009,.068);
       box(body,cream,-.048,.353,-.198,.091,.032,.004,.068);
       for(let i=0;i<2;i++)oval(body,0xbcb9a9,-.003-i*.089,.354,-.201,.0021,.0021,.002);
       for(const y of [.504,.557])oval(body,0xdeae7d,0,y,-.14+(y-.504)*.32,.005,.005,.004);
     }else{
       // A folded herringbone tea towel hangs over the waistband.
       const edge=new T.Color(trim).multiplyScalar(.444);
       for(const s of [-1,1]){
         cord(body,edge,.014,[[s*.106,.191,-.17],[s*.172,.173,-.099],[s*.199,.173,.011],[s*.126,.186,.118],[0,.178,.145]]);
         cord(body,0x94775b,.0013,[[s*.111,.39,-.174],[s*.112,.339,-.171],[s*.113,.247,-.171]]);
         cord(body,0x5a3c2a,.0127,[[s*.133,.571,.052],[s*.116,.455,.143],[s*.049,.318,.148],[-s*.096,.176,.121]])
       }
       for(let k=0;k<9;k++){
         const x=.033+.013*k,z=-.204+1.421*x*x;
         cord(body,k===6||k===7?0x864335:0xd5c9b8,.009,[[x,.168,z+.03],[x,.189,z],[x+.011,.106,z-.007*sin(k*2)],[x+.004,.012,z-.021],[x-.004,.008*k-.098,z-.017]])
       }
     }
   }else if(guest.waistcoat){
     guest.waistcoat(T,body,batches.get(body),{cut,cord,oval,box})
   }else if(suit){
     cut(body,cream,guest.cast?[[.633,.069,.078,-.004,0,0x93765c],[.619,.085,.096,-.005],[.59,.105,.111],[.58,.121,.112]]:[[.655,.073,.082,-.006],[.632,.087,.095],[.58,.113,.105]],.007,22);
     fold(1,cream,[[.616,-.066,.066,-.107],[.56,-.087,.087,-.136],[.5,-.081,.081,-.16],[.412,-.052,.052,-.176],[.328,0,.005,-.164]]);
     if(guest.cast){
       // A shadow beneath the knot, a pinched dimple and a satin edge.
       fold(1,0x2d121c,[[.61,-.03,.03,-.131],[.577,-.024,.024,-.154],[.49,-.031,.03,-.171],[.421,-.032,.032,-.184],[.321,0,.002,-.173]]);
       fold(1,trim,[[.581,-.018,.018,-.159],[.569,-.015,.015,-.158],[.487,-.026,.024,-.18],[.444,-.029,.028,-.19],[.374,-.03,.025,-.187],[.319,-.002,.002,-.181]]);
       fold(1,0x671023,[[.572,-.002,.006,-.164],[.552,-.003,.003,-.169],[.51,0,.001,-.178]]);
       fold(1,trim,[[.613,-.023,.023,-.131],[.607,-.029,.029,-.15],[.584,-.018,.018,-.164],[.579,-.015,.015,-.164]]);
       cord(body,0xc18f52,.0025,[[-.021,.447,-.197],[.03,.449,-.197]]);
       oval(body,0xead4a3,.021,.449,-.2,.004,.004,.0015)
     }else fold(1,trim,[[.596,-.028,.028,-.132],[.558,-.015,.015,-.149],[.55,-.019,.019,-.153],[.441,-.028,.028,-.184],[.374,-.027,.026,-.181],[.323,-.002,.002,-.174]]);
     for(const s of [-1,1]){
       if(guest.cast){
         fold(s,0x8f785a,[[.618,.018,.066,-.109,-.013],[.586,.021,.092,-.149,.01],[.514,.049,.052,-.167]]);
         fold(s,cream,[[.622,.018,.061,-.112,-.009],[.601,.024,.086,-.143,.006],[.584,.025,.081,-.155,.006],[.527,.049,.052,-.17]]);
         cord(body,0xddc2a4,.0012,[[s*.022,.601,-.149],[s*.04,.56,-.166],[s*.05,.532,-.17]]);
         cord(body,0x55505c,.0016,[[s*.086,.58,-.126],[s*.141,.531,-.136],[s*.093,.503,-.158]]);
       }else fold(s,cream,[[.638,.021,.064,-.1,-.009],[.594,.023,.092,-.136,.017],[.531,.051,.052,-.164]]);
       fold(s,0x393442,[[.609,.078,.109,-.118,-.012],[.531,.082,.167,-.157,-.008],[.495,.069,.118,-.176,.02],[.491,.067,.152,-.18,-.026],[.419,.044,.112,-.187,-.008],[.337,.006,.07,-.176],[.219,.005,.006,-.142]]);
       cord(body,0x544955,.0024,[[s*.123,.492,-.163],[s*.091,.405,-.175],[s*.009,.233,-.147]])
     }
     fold(-1,trim,[[.412,.118,.143,-.176,.014],[.408,.112,.166,-.176,-.001],[.393,.111,.172,-.176,.007]]);
     cord(body,top,.008,[[.106,.391,-.165],[.141,.398,-.154],[.177,.402,-.129]].map(([x,y,z])=>[-x,y,z]));
     for(let i=0;i<3;i++)oval(body,0xb69b60,0,.054+.079*i,-.148,.007,.007,.004)
   }else if(guest.cast&&(fit==='shirt'||fit==='polo')){
     // Turned collar with a darker facing. The seams follow the chest.
     const under=new T.Color(top).multiplyScalar(.49);
     const collar=new T.Color(top).lerp(new T.Color(trim),.136);
     const thread=new T.Color(collar).multiplyScalar(1.56);
     cut(body,collar,[[.632,.074,.085],[.609,.094,.096],[.592,.118,.093]],.006,20);
     for(const s of [-1,1]){
       fold(s,under,[[.618,0,.058,-.092],[.564,0,.071,-.12],[.51,0,.039,-.143],[.452,0,.002,-.168]]);
       fold(s,collar,[[.627,.027,.068,-.091,.009],[.605,.03,.085,-.113,-.006],[.577,.035,.111,-.128,-.021],[.528,.05,.096,-.149,.006],[.488,.076,.079,-.166,.001]]);
       cord(body,thread,.0013,[[.054*s,.623,-.095],[.086*s,.593,-.105],[.108*s,.557,-.115],[.092*s,.527,-.139],[.077*s,.495,-.16]])
     }
     const seam=[[.474,-.164],[.417,-.177],[.345,-.16],[.286,-.135],[.206,-.133],[.152,-.136],[.109,-.144],[.071,-.15]];
     for(const s of [-1,1])fold(s,s>0?under:collar,seam.map(([y,z])=>[y,.001,s>0?.008:.012,z]));
     for(const i of [0,2,4,6]){
       const [y,z]=seam[i];oval(body,0xdfcdb4,-.001,y,z-.005,.006,.006,.003);oval(body,under,-.001,y,z-.008,.002,.002,.002)
     }
     fold(-1,collar,[[.431,.051,.141,-.18],[.418,.051,.141,-.178],[.35,.052,.138,-.164],[.318,.097,.098,-.147]]);
     fold(-1,under,[[.423,.049,.146,-.181],[.42,.05,.145,-.181]]);
     if(guest.local===9){
       oval(body,0x1b2934,-.081,.444,-.173,.006,.029,.005,.035,.23);
       oval(body,0xbaa477,-.083,.425,-.178,.002,.019,.002,.035,.18)
     }
   }else if(fit==='shirt'||fit==='polo'){
     for(const s of [-1,1])box(body,trim,s*.056,.538,-.137,.074,.151,.018,-s*.46,.22,-s*.28);
     for(let i=0;i<6;i++)oval(body,gold,0,.04+.082*i,-.149+.011*sin(i*.89),.008,.008,.005)
   }
   if(fit==='polo'&&!clerk){
     box(body,cream,-.111,.411,-.153,.078,.042,.008,0,0,.41);
     box(body,trim,-.111,.414,-.158,.049,.011,.006,0,0,.41)
   }
   if(tank||fit==='tee'){
     if(!tank&&!guest.portrait){
       cut(body,trim,[[.403,.219,.159,-.012],[.371,.217,.161,-.012]]);
       cut(body,trim,[[.357,.214,.16,-.012],[.347,.212,.158,-.012]])
     }
     if(training){
       drape(body,1,top,[
         [.608,.079,.08,0,0,.003],[.6,.111,.092],[.58,.166,.107],
         [.555,.187,.119,-.002],[.51,.2,.126,-.004],[.473,.192,.137,-.008]
       ],.006)
     }else if(port&&tank){
       if(guest.portrait){
         // Fold the binding inwards. The low view over the desk can see
         // over the rim, right down to the base of the neck.
         const hem=new T.Color(trim).multiplyScalar(.51);
         cut(body,top,[[.576,.064,.071,0,0,hem],[.592,.09,.093,0,0,hem],
           [.595,.094,.096],[.591,.103,.098],[.583,.128,.104],[.574,.148,.108],
           [.567,.166,.112],[.557,.171,.112],[.54,.169,.107]],.003,32)
       }else{
         const hem=new T.Color(top).multiplyScalar(.65),start=batches.get(body).p.length;
         cut(body,top,[[.572,.068,.071,0,0,hem],[.596,.089,.089,0,0,hem],[.597,.095,.094,0,0,trim],
           [.595,.103,.096,0,0,trim],[.591,.112,.096,0,0,hem],[.587,.129,.101],
           [.58,.149,.109],[.569,.156,.11],[.556,.161,.106],[.545,.162,.106]],.003,40);
         const {p}=batches.get(body);
         for(let j=start;j<p.length;j+=3){
           const front=clamp(-p[j+2]*10),dip=front*front*clamp((p[j+1]-.546)/.05);
           p[j+1]-=.036*dip;p[j+2]-=.017*dip
         }
       }
       if(!guest.portrait){
         const chain=[[0,.627,.081],[.046,.621,.063],[.057,.612,.027],[.059,.606,-.025],
           [.068,.59,-.065],[.077,.577,-.096],[.075,.551,-.121],[.067,.511,-.137],[.047,.463,-.159]];
         cord(body,0xdaa464,.0019,[...chain,[0,.427,-.174],...chain.reverse().map(([x,y,z])=>[-x,y,z])])
       }
       if(!guest.portrait)oval(body,0xdca660,0,.421,-.177,.012,.016,.003);
       if(!guest.portrait)for(const s of [-1,1])cord(body,new T.Color(top).multiplyScalar(1.18),.0035,[[.125*s,.58,-.061],[.128*s,.543,-.079],[.132*s,.478,-.106],[.15*s,.433,-.107],[.177*s,.39,-.076]])
     }else if(guest.portrait){
       const rim=new T.Color(top).multiplyScalar(.72);
       cut(body,trim,[[.602,.06,.06,0,0,rim],[.614,.072,.08,-.006],[.612,.085,.086,-.006],
         [.596,.109,.094,-.004],[.593,.112,.096,-.004,0,rim],[.577,.157,.107],[.555,.179,.106]],.002,28)
     }else cut(body,trim,[[.615,.081,.091],[.604,.107,.101]],.004);
     if(tank&&!port){
       for(let i=0;i<21;i++){
         const r=(i-10)/10;oval(body,gold,.113*r,.4+.165*Math.abs(r)**1.5,-.177+.064*r*r,.006,.013,.005)
       }
       oval(body,gold,0,.395,-.171,.018,.021,.006)
     }
   }
 }else{
   cut(pelvis,denim,[[.035,.153,.118],[-.023,.177,.126],[-.061,.184,.127],[-.098,.17,.117],[-.121,.138,.092],[-.14,.07,.051],[-.146,.001,.001]],.007);
   cord(pelvis,0x465162,.002,[[.011,-.02,-.127],[.011,-.071,-.127],[.006,-.102,-.116],[-.004,-.115,-.103]]);
   // The shirt follows the curved jacket front. The leather and its two
   // open zips move together when Keith leans or reaches for the door.
   const rows=[
     [.609,.083,.087,.057],[.592,.128,.106,.054],[.561,.19,.129,.05],
     [.53,.228,.146,.046],[.469,.236,.16,.048],[.389,.216,.153,.052],
     [.289,.194,.145,.057],[.218,.188,.141,.059],[.17,.198,.151,.061],
     [.138,.19,.144,.064],[.099,.205,.156,.066],[.082,.2,.151,.069],
     [.059,.216,.157,.072],[.04,.209,.151,.076],[.035,.207,.151,.076],
     [-.024,.21,.15,.081]
   ];
   cut(body,leather,[...rows.map(([y,w,b])=>[y,w,b,0,0,y<.04?0x161921:leather]),[-.029,.001,.001]],.014,36);
   // Gather the jacket above the waistband. The top of each wrinkle
   // catches the low sun while its underside stays in shadow.
   const shell=batches.get(body);
   for(let i=0;i<rows.length;i++)for(let j=0;j<36;j++){
     const k=3*(i*36+j),a=turn*j/36,side=Math.abs(sin(a));
     const wrinkle=sin(a*8+i*.64)+.27*sin(a*15-i);
     const depth=side*side*(i>7?.014:.007)*wrinkle;
     shell.p[k]+=sin(a)*depth;
     shell.p[k+1]+=cos(a*2-i*.49)*side*.008;
     shell.p[k+2]+=cos(a)*depth;
     const tint=(1+.122*wrinkle*side)*(i===9||i===11?.7:1);
     for(let n=0;n<3;n++)shell.c[k+n]*=tint
   }
   // Rolled collar and yoke. Stop the trim just above the embroidered wheel.
   const panels=batches.get(body),collar=panels.p.length,silver=0xa6a49f;
   cut(body,deep,[[.637,.095,.087,.005],[.627,.107,.099,.005],[.587,.125,.112],[.577,.14,.114]],.008);
   cord(body,0x44454a,.0025,[[-.209,.513,.068],[-.133,.529,.122],[0,.538,.145],[.133,.529,.122],[.209,.513,.068]]);
   for(let k=collar;k<panels.p.length;k+=3)panels.p[k+1]+=min(0,panels.p[k+2])*.59;
   for(const side of [-1,1]){
     const zip=[];
     for(let j=0;j<rows.length;j++){
       const [y,width,r,gap]=rows[j];
       for(let i=0;i<=5;i++){
         const x=side*gap*i/5,z=-r*Math.sqrt(1-(x/width)**2)-.006;
         const k=panels.p.length/3;
         panels.p.push(x,y,z);
         const light=j===0?.56:j===1?.82:1-i*i*.009;
         panels.c.push(.96*light,.935*light,.88*light);
         if(j&&i)panels.index.push(...(side===-1?[k-7,k-1,k,k-7,k,k-6]:[k-7,k,k-1,k-7,k-6,k]));
         if(i===5)zip.push(new T.Vector3(x,y,z))
       }
     }
     const seam=new T.CatmullRomCurve3(zip);
     solid(body,new T.TubeGeometry(seam,25,.0042,6),deep,0,0,0,1,1,1);
     solid(body,new T.TubeGeometry(seam,25,.00165,5),silver,0,0,-.004,1,1,1);
     // Narrow point collar and the raised seam at the shoulder.
     cut(body,deep,[[.603,.001,.001,-.061,side*.091],[.597,.053,.047,-.054,side*.094],[.575,.062,.066,-.066,side*.095],[.538,.058,.031,-.118,side*.102],[.475,.005,.006,-.138,side*.128]],0,10);
     oval(body,0x343840,side*.081,.54,-.142,.006,.058,.006,side*.54,.24,-side*.17);
     box(body,deep,side*.142,.137,-.117,.018,.124,.012,side*.43,-.027,-side*.54)
   }
   box(body,silver,.079,.013,-.152,.012,.041,.008,-.21);
   for(const side of [-1,1]){
     cord(body,0x474849,.0021,[[.145*side,.522,.107],[.176*side,.462,.113],[.169*side,.399,.096],[.152*side,.296,.098],[.151*side,.224,.093],[.161*side,.138,.092],[.161*side,.059,.104]]);
     for(const y of [.175,.19])cord(body,0x4e4336,.0015,[[side*.141,y,-.123],[side*.162,y+.018,-.098],[side*.174,y+.03,-.072]])
   }
 }
 let ticket;
 const limbs=[-1,1].map(s=>{
   const arm=joint(body,(guest?.portrait?slim?.175:.191:tank?.191:suit&&guest.cast?.207:.223)*s,port?.518:.533),elbow=joint(arm,0,-.297);
   if(port&&!clerk&&guest?.local!=='ren'&&!guest?.portrait)arm.scale.set(slim?.797:.934,1,slim?.837:.964);
   if(guest){
     const sleeve=guest.local==='ren'?cream:suit?guest.top:skin;
     const shaped=guest.portrait||guest.articulated||guest.hands||guest.cast&&tank;
     if(guest.local==='ren')linen(arm,s,[
       [.078,0,0,0,-.059*s],[.074,.036,.041,0,-.053*s],[.067,.053,.061,0,-.041*s],
       [.053,.069,.074,0,-.032*s],[.031,.079,.082,0,-.02*s],
       [.013,.084,.086,0,-.016*s],[-.013,.083,.087,0,-.012*s],[-.037,.08,.083,0,-.009*s],
       [-.089,.072,.075,.002,0],[-.17,.069,.072,.004,0],
       [-.239,.069,.07,.005,0],[-.291,.064,.063,.003,0],[-.337,.029,.037,0,0]
     ]);
     else if(guest.cast&&suit)drape(arm,s,sleeve,[
       [.069,.021,.026,0,-.048,.002],[.063,.052,.067,0,-.038,-.004],[.049,.078,.087,0,-.028,-.008],[.019,.099,.109,0,-.02,-.009],
       [-.046,.094,.098,0,-.018,.008],[-.115,.081,.087,0,0,-.005],[-.16,.077,.08,.007,0,.014],
       [-.222,.074,.08,-.001,0,-.007],[-.257,.068,.074,.001,0,.008],[-.302,.064,.066],[-.329,.049,.046]
     ],.013);
     else if(shaped){
       // Shape the deltoid and the turn into the biceps. Under a short
       // sleeve only the lower half of the arm needs to be modelled.
       if(!guest.forearm)cut(arm,skin,[
         ...(tank?[[.06,0,0,0,-s*.072],[.058,.019,.029,0,-s*.058],[.052,.038,.047,0,-s*.047],
           [.039,.053,.064,0,-s*.036],[.022,.062,.072,0,-s*.024],[.002,.066,.075,0,-s*.012],
           [-.035,.064,.072,-.001,-s*.002],[-.073,.062,.067]]:[]),
         [-.126,.056,.062,-.004],[-.166,.057,.064,-.004],[-.214,.054,.057],[-.261,.049,.049,.004],
         [-.298,.043,.046,.005],[-.326,.027,.031],[-.337,.001,.001]
       ],0,20)
     }else if(clerk||guest.cast&&!tank&&!suit)cut(arm,sleeve,[[-.121,.069,.069],[-.184,.068,.07],[-.238,.059,.063],[-.294,.054,.057],[-.328,.024,.021]]);
     else cut(arm,sleeve,[[.053,.006,.009],[.043,.053,.057],[.016,.078,.075],[-.043,.081,.079],[-.112,.071,.072],[-.187,.069,.07],[-.231,.059,.063],[-.29,.054,.059],[-.328,.038,.034]]);
     if((clerk||guest.portrait)&&!tank){
       const hem=new T.Color(guest.top).multiplyScalar(.56);
       drape(arm,s,guest.top,[
         [.064,.016,.021,0,-.062],[.059,.039,.05,0,-.048,-.004],
         [.036,.066,.076,0,-.029,-.01],[.012,.078,.083,0,-.017,-.008],
         [-.025,.081,.087,0,-.009,-.004],[-.067,.08,.084,0,-.003,.003],
         [-.107,.08,.084,0,0,-.009],[-.141,.076,.081,0,.002,.006],
         [-.155,.079,.081,0,.004,.01,hem],[-.157,.08,.083,0,.004,.01],
         [-.166,.08,.083,0,.004,.01],[-.167,.065,.067,0,.004,.01,hem]
       ],.025);
       if(guest.forearm){
         // A soft, close-fitting sleeve leaves room at the rolled hem.
         const {p}=batches.get(arm);
         for(let k=0;k<p.length;k+=3){
           const taper=clamp((.049-p[k+1])*8.56);
           p[k]*=1-.117*taper;
           p[k+2]*=1-.108*taper
         }
       }
     }else if(guest.cast&&!tank&&!suit){
       const dark=new T.Color(guest.top).multiplyScalar(.61);
       drape(arm,s,guest.top,[
         [.052,.031,.038,0,-.055],[.047,.059,.06,0,-.047,.002],[.022,.085,.088,0,-.018,-.012],
         [-.018,.093,.095,0,-.013,-.005],[-.061,.09,.093,0,0,.006],
         [-.109,.085,.088,0,0,-.012],[-.13,.087,.091,0,0,.01],[-.143,.082,.084,0,0,.006,dark],
         [-.147,.089,.091,0,0,.005],[-.158,.089,.09,0,0,.005],[-.161,.085,.09,0,0,.005,dark],
         [-.163,.073,.074,0,0,.005,dark]
       ],.021)
     }else if(!tank&&!suit){
       cut(arm,guest.top,[[.063,.009,.008],[.041,.078,.076],[.008,.087,.088],[-.128,.086,.083],[-.151,.088,.082],[-.152,.088,.082,0,0,guest.trim],[-.173,.087,.081,0,0,guest.trim]],.012)
     }
     if(!ren&&!guest.forearm&&shaped&&(!suit||guest.portrait)){
       cut(elbow,skin,[[.047,.017,.021],[.028,.039,.039],[.002,.047,.047],[-.036,.054,.051],
         [-.083,.051,.049],[-.152,.043,.041],[-.209,.035,.037],[-.25,.03,.036],
         [-.272,.029,.034],[-.29,.021,.026],[-.299,.002,.002]],0,18)
     }else if(!ren&&!guest.forearm)cut(elbow,sleeve,[[.049,.022,.029],[.009,.055,.055],[-.046,.062,.061],[-.097,.059,.058],[-.166,.049,.047],[-.242,.04,.04],[-.285,.036,.038]]);
     if(suit&&!ren)cut(elbow,cream,guest.articulated?
       [[-.244,.047,.049],[-.266,.044,.047],[-.268,.043,.046],[-.268,.034,.039,0,0,0x7e6959],[-.264,.032,.033]]:
       [[-.244,.047,.049],[-.268,.041,.046]]);
     if(guest.local==='ren'){
       linen(elbow,s,[[.05,.022,.033],[.008,.066,.069],[-.035,.072,.071],[-.08,.065,.067]]);
       drape(elbow,s,0xcfc7b2,[
         [-.04,.058,.068,0,0,.009,0x957459],[-.051,.073,.076,0,0,.009],
         [-.054,.073,.076,0,0,.009],[-.091,.07,.072,0,0,-.007],
         [-.096,.069,.071,0,0,-.007,0xbaa787],[-.097,.055,.056,0,0,-.006,0x8c674b],
         [-.094,.052,.053,0,0,-.006,0x5e4236],[-.085,.041,.037,0,0,-.005,0x4e3328]
       ],.02);
       cord(elbow,0xab8a72,.0011,Array.from({length:25},(_,k)=>{
         const a=turn*k/24;
         return [.071*sin(a),-.087-.005*s*sin(a)-.003*cos(a),.073*cos(a)]
       }));
       if(s===-1){
         cut(elbow,0x38231c,[[-.219,.034,.039],[-.221,.037,.04],[-.242,.036,.04],[-.244,.033,.037]],0,28);
         const rim=0xcfa959;
         oval(elbow,rim,-.038,-.231,.005,.007,.022,.022);
         oval(elbow,0x181c1e,-.042,-.231,.005,.004,.019,.019);
         for(let k=0;k<12;k++){
           const angle=k*PI/6;
           oval(elbow,0xe2cc94,-.0448,-.231+.015*cos(angle),.005+.015*sin(angle),.0009,.001,.001)
         }
         box(elbow,cream,-.046,-.228,.001,.001,.012,.001,0,-.87);
         box(elbow,rim,-.046,-.234,.008,.001,.01,.001,0,-.73);
         oval(elbow,rim,-.047,-.231,.005,.0016,.0015,.0015)
       }
     }
     if(s===1&&guest.local===1){
       cut(elbow,0x49281c,[[-.228,.047,.048],[-.237,.047,.049],[-.263,.046,.048]]);
       oval(elbow,0xbc9963,.045,-.244,0,.008,.028,.025);
       oval(elbow,0x13202b,.051,-.244,0,.006,.023,.022);
       box(elbow,cream,.057,-.239,-.003,.002,.018,.002,0,.37)
     }else if(s===1&&!training&&!ren){
       if(guest.articulated&&!suit)cut(elbow,0xc99652,[
         [-.231,.032,.037],[-.233,.037,.04],[-.234,.038,.041,0,0,0xffdfa2],
         [-.237,.038,.041],[-.238,.037,.04,0,0,0x784723],[-.239,.038,.041],
         [-.244,.038,.041],[-.245,.037,.04,0,0,0xf0c084],[-.246,.031,.033]
       ],0,32);
       else if(guest.portrait&&slim)cut(elbow,0xc99652,[[-.233,.034,.04],[-.235,.036,.041],[-.24,.035,.041],[-.242,.033,.039]],0,24);
       else cut(elbow,gold,[[-.248,.046,.047],[-.263,.044,.045]])
     }
   }else{
     // Round deltoid, then room for the upper arm under the leather.
     drape(arm,s,leather,[
       [.041,.006,.006,0,-.064],[.034,.052,.055,0,-.055,-.005],
       [.018,.072,.078,0,-.037,-.009],[-.008,.084,.09,0,-.023,-.012],
       [-.052,.089,.094,0,-.012,-.009],[-.098,.081,.09,0,-.007,-.01],
       [-.125,.084,.092,.003,-.006,-.013],[-.145,.077,.085,.004,-.004,-.017],
       [-.186,.072,.081,.006,0,.012],[-.198,.075,.084,.007,0,.016],
       [-.214,.069,.075,.007,0,.018],[-.247,.079,.081,.004,0,-.006],
       [-.264,.07,.074,.005,0,-.014],[-.282,.076,.077,.005,0,-.013],
       [-.312,.066,.066,.004],[-.337,.05,.052,.002],[-.355,.007,.009]
     ]);
     drape(elbow,s,0x252830,[
       [.054,.025,.03],[.028,.059,.061],[.002,.068,.07,.004],
       [-.029,.074,.079,.002,0,.011],[-.048,.071,.074,.001,0,.015],
       [-.072,.076,.078,0,0,.006],[-.125,.066,.07,0,0,-.016],
       [-.147,.069,.072,0,0,-.021],[-.161,.061,.061,0,0,-.018],
       [-.191,.068,.07,0,0,.004],[-.203,.063,.065,0,0,.009],
       [-.216,.064,.067,0,0,.008],[-.231,.055,.057]
     ]);
     cut(elbow,0x17191e,[[-.225,.055,.057],[-.228,.058,.06],[-.241,.058,.059],[-.272,.05,.052],[-.279,.052,.055],[-.284,.052,.055],[-.285,.034,.035]]);
     cord(arm,0x393b40,.0019,[[s*.018,.016,.044],[s*.054,-.024,.059],[s*.061,-.088,.054],[s*.061,-.142,.05],[s*.059,-.184,.047],[s*.057,-.223,.045]]);
     cord(elbow,0x42444b,.0016,[[s*.063,-.059,.041],[s*.058,-.1,.041],[s*.056,-.14,.038],[s*.052,-.17,.033],[s*.051,-.215,.031]]);
     oval(elbow,0x9b9687,s*.055,-.252,.003,.005,.009,.009);
     if(s===-1){
       cut(elbow,gold,[[-.279,.057,.055],[-.301,.056,.055]]);
       oval(elbow,ink,-.051,-.288,0,.01,.021,.022)
     }
   }
   let wrist,fingers,thumb;
   if(guest?.local==='ren'||guest?.local===12||guest?.hands){
     // The heel of the palm can lie on the counter while the forearm
     // slopes up to the elbow. Fold the fingers around the glass.
     wrist=joint(elbow,0,-.27);fingers=joint(wrist,0,-.092);
     const shade=new T.Color(skin).multiplyScalar(.78);
     const palm=guest.palm?.(wrist,s);
     if(palm){
       const mesh=new T.Mesh(palm,cloth);
       mesh.castShadow=mesh.receiveShadow=true;
       wrist.add(mesh)
     }else if(ren||guest.articulated||guest.portrait){
       // In the close desk shots the palm turns down over the keys. The
       // knuckles, nails and finger pads are part of the same two meshes.
       const warm=new T.Color(skin).lerp(new T.Color(0x953d2e),.17);
       const club=ren||guest.articulated;
       const nail=new T.Color(skin).lerp(new T.Color(0xefcaba),club?.27:.32);
       const tip=new T.Color(nail).lerp(new T.Color(cream),.35);
       const crease=new T.Color(warm).multiplyScalar(.88);
       wrist.userData.sides=ren||guest.forearm?36:16;
       cut(wrist,skin,[
         ...(guest.forearm??(ren?[[.227,.039,.039],[.19,.051,.049],[.151,.048,.047],[.117,.043,.041],
           [.076,.036,.038],[.052,.033,.036],[.033,.031,.034],[.021,.029,.033],[.012,.027,.033]]:
           [[.039,.009,.017],[.019,.024,.031]])),
         [.003,.027,.033],[-.006,.026,.033],[-.014,.024,.034],
         [-.031,.023,.042,-.002],[-.052,.022,.045],[-.075,.018,.043,.002],
         [-.087,.017,.042,0,0,warm],[-.096,.011,.036],[-.097,.001,.017]
       ],0,wrist.userData.sides);
       // Rotate the base of the thumb out from the palm, then tuck the
       // tip inwards to clear the handle when the fingers close.
       if(club){
         thumb=joint(wrist,-s*.008,-.018,-.013);
         cut(thumb,skin,[
           [.011,.006,.009],[-.004,.015,.017,-.009],[-.021,.015,.017,-.021,0,warm],
           [-.032,.014,.013,-.032],[-.038,.012,.012,-.041],
           [-.047,.011,.011,-.049,0,warm],[-.061,.01,.01,-.057],
           [-.069,.008,.007,-.058],[-.073,.002,.003,-.058,0,warm],[-.0735,0,0,-.058,0,warm]
         ],0,14);
         // The last joint turns away from the glass. Camber the nail
         // across the pad so its free edge stays on the end of the thumb.
         const {p}=batches.get(thumb),start=p.length;
         cut(thumb,nail,[
           [-.051,.003,.0007,-.062,0,crease],[-.053,.0055,.0011,-.063],
           [-.058,.0066,.0011,-.0656],[-.061,.0066,.0012,-.0669],
           [-.065,.0063,.001,-.066],[-.066,.0058,.001,-.0659,0,tip],
           [-.067,.004,.0009,-.0654,0,tip]
         ],0,14);
         for(let j=start;j<p.length;j+=3)p[j+2]+=p[j]*p[j]*42
       }else{
       cut(wrist,skin,[
         [-.008,.006,.007,-.018,-s*.013],[-.028,.017,.023,-.03,-s*.014],
         [-.044,.016,.018,-.042,-s*.019],[-.054,.013,.015,-.052,-s*.026],
         [-.061,.012,.014,-.057,-s*.03,warm],[-.07,.011,.012,-.058,-s*.034],
         [-.082,.009,.011,-.057,-s*.039],[-.087,.003,.004,-.056,-s*.04,warm]
       ],0,12);
       oval(wrist,nail,-s*.031,-.077,-.064,.006,.009,.0015,.35*s,-.07,-.42*s)
       }
       for(let i=0;i<4;i++){
         const z=.031-i*.0206,h=[.056,.073,.08,.072][i],r=i===0?.0082:.0096;
         const base=s*(.003-.0013*i),off=(1.5-i)*.002;
         const {p,c}=batches.get(fingers),start=p.length;
         cut(fingers,skin,[
           [.013,r*.7,r*.84,z,base],[.003,r*1.34,r*1.11,z,base,cheek],
           [-.119*h,r*1.12,r,z,base],[-.36*h,r*.94,r*.92,z,base],
           ...(club?[
             [-.39*h,r*1.01,.962*r,z,base],[-.416*h,r*1.01,r,z,base,crease],
             [-.432*h,r*1.04,r,z,base,cheek],[-.46*h,r*.996,r,z,base,warm]
           ]:[[-.43*h,r*1.01,r,z,base,warm]]),
           [-.49*h,r,r*.95,z,base],
           [-.66*h,r*.85,r*.81,z+off,base-s*.003],
           ...(club?[[-.695*h,r*.894,r*.87,z+off,base-s*.004,crease]]:[]),
           [-.722*h,r*.91,r*.88,z+off,base-s*.004,warm],
           [-.851*h,r*.81,r*.838,z+off,base-s*.007],
           [-.93*h,r*.75,r*.73,z+off,base-s*.008],
           [-h,r*.38,r*.48,z+off,base-s*.009,warm],[-h-.001,0,0,z+off,base-s*.009,warm]
         ],0,club?14:9);
         if(club){
           for(let j=start;j<p.length;j+=3){
             const back=clamp(.5+s*(p[j]-base)/r),u=-p[j+1]/h;
             const pad=clamp((.19-u)*5);
             if(u>.36&&u<.48)p[j+1]+=(p[j+2]-z)*.11;
             p[j]+=s*.0041*pad*back;
             const dark=1-.167*pad-.094*(1-back);
             c[j]*=dark;c[j+1]*=dark;c[j+2]*=dark
           }
           // Follow the taper of the last phalanx, then turn the free edge
           // over the fingertip. The whole bed bends with the last joint.
           cut(fingers,nail,[
             [-.758*h,.0007,.0029,z+off,base+s*(r*.91-.0055),crease],
             [-.805*h,.0011,.0054,z+off,base+s*(r*.792-.0059)],
             [-.88*h,.0012,.0055,z+off,base+s*(r*.762-.0075)],
             [-.938*h,.001,.0046,z+off,base+s*(r*.68-.008)],
             [-.955*h,.0006,.0036,z+off,base+s*(r*.59-.008),tip]
           ],0,12)
         }else oval(fingers,nail,base+s*.0007,-.864*h,z+off,.0018,.0078,.0059,-.184*s)
       }
       if(club){
         // The two distal joints are relaxed, even when the fingers
         // aren't clasping the glass. Keep the nail on the end joint.
         const {p}=batches.get(fingers);
         for(let j=0;j<p.length;j+=3){
           const length=max(0,-p[j+1]-.026);
           const bend=length*length*7;
           p[j]-=s*bend;p[j+1]+=bend*.239
         }
       }
     }else{
       cut(wrist,skin,[[.016,.029,.034],[-.008,.024,.037],[-.044,.026,.047],[-.079,.021,.043],[-.093,.018,.042],[-.102,.004,.018]],0,16);
       oval(wrist,skin,-s*.017,training?-.037:-.045,-.036,.018,.038,.021,-s*.44,.63);
       oval(wrist,skin,-s*.039,training?-.047:-.063,-.057,.014,.031,.013,-s*.82,-.2);
       for(let i=0;i<4;i++){
         const z=.03-i*.021,h=[.052,.068,.077,.069][i];
         oval(wrist,skin,s*.004,-.09,z,.014,.017,.012);
         oval(fingers,skin,0,-.26*h,z,.011,.36*h,.011,-s*.07);
         oval(fingers,shade,-s*.006,-.732*h,z,.01,.32*h,.01,-s*.241);
         oval(fingers,cheek,s*.003,-.917*h,z,.002,.009,.006,-s*.241)
       }
     }
   }else if(port){
     // Each finger has a different reach. The thumb lies opposite the palm.
     const shadow=new T.Color(skin).multiplyScalar(.77);
     cut(elbow,skin,[[-.259,.027,.038],[-.282,.031,.039],[-.321,.031,.052,-.002],[-.36,.023,.05,-.003],[-.37,.018,.043],[-.378,.002,.003]],0,11);
     for(let j=0;j<4;j++){
       const z=.033-j*.023,h=[.03,.041,.047,.043][j],bend=.21+.093*(3-j);
       oval(elbow,skin,-.003*s,-.35-h*.5,z,.013,h*.83,.011,-s*bend);
       oval(elbow,shadow,-s*(.008+h*bend),-.361-h,z-.001,.011,.023,.01,-s*.86);
       oval(elbow,cheek,.015*s,-.35,z,.01,.012,.009)
     }
     oval(elbow,skin,-s*.022,-.322,-.042,.02,.04,.022,-s*.51,.42);
     oval(elbow,skin,-s*.038,-.347,-.058,.014,.029,.014,-s*.156,-.23);
     if(zia&&s===1){
       // The second stub changes hands in front of the car window.
       for(let i=0;i<2;i++){
         const stub=joint(elbow,-.025+i*.004,-.348,-.059-i*.004);
         stub.rotation.set(.086,-.4,-.16+i*.43);
         box(stub,cream,0,-.061,0,.073,.135,.0025);
         for(const side of [-1,1]){
           const face=(tone,x,y,w,h)=>box(stub,tone,x,y,.0017*side,w,h,.00065);
           face(0x163e52,0,-.114,.073,.025);
           face(0xc75832,-.032,-.044,.006,.104);
           for(let k=0;k<4;k++)face(k?0x74655c:0x173a47,0,-.086+k*.009,k===2?.034:.051,k?.003:.007);
           for(let k=0;k<9;k++)face(0x47392a,-.032+k*.008,-.096,.004,.0015);
           for(let k=0;k<8;k++)face(0x574232,.013-k*.004,-.029,k%3?.001:.0025,.02)
         }
         if(i)ticket=stub
       }
     }
   }else{
     oval(elbow,skin,0,-.327,-.006,.039,.074,.051);
     oval(elbow,cheek,-s*.024,-.322,-.043,.018,.042,.021,0,.36);
     for(let j=0;j<4;j++)oval(elbow,skin,0,-.375,.028-.022*j,.018,.046-.006*Math.abs(j-1),.014,-s*.17)
   }
   const hip=joint(root,.105*s),knee=joint(hip,0,-.457),shoe=joint(knee,0,-.457);
   if(port){
     hip.scale.set(slim?.88:.91,1,.956);
     shoe.scale.set(.979,1,.962)
   }
   if(shorts){
     cut(hip,denim,[[.039,.04,.045],[.009,.087,.107],[-.081,.109,.119],[-.23,.112,.116],[-.313,.117,.119],[-.325,.09,.096]],.015);
     cut(hip,skin,[[-.295,.093,.096],[-.372,.077,.084],[-.434,.067,.077],[-.462,.071,.081],[-.492,.051,.057]]);
     cut(knee,skin,[[.034,.051,.052],[-.012,.066,.074],[-.13,.073,.079,.011],[-.23,.056,.059,.008],[-.347,.042,.049]]);
     cut(knee,cream,[[-.246,.058,.065],[-.331,.046,.054],[-.422,.045,.052]]);
     cut(knee,guest.trim,[[-.271,.057,.065],[-.287,.055,.062]])
   }else if(guest){
     cut(hip,denim,[[.041,.035,.042],[.009,.079,.091],[-.075,.106,.113],[-.164,.11,.119],[-.232,.098,.106],[-.34,.096,.101],[-.408,.09,.098],[-.458,.084,.09],[-.49,.059,.064]],.019);
     if(!port)box(hip,denim,s*.099,-.187,.017,.023,.132,.114);
     else{
       const selvedge=new T.Color(denim).multiplyScalar(1.65);
       cord(hip,selvedge,.002,[[.106*s,-.102,.014],[.098*s,-.242,.016],[.094*s,-.35,.014],[.088*s,-.409,.014]]);
       cord(knee,selvedge,.002,[[.084*s,-.018,.015],[.084*s,-.121,.019],[.073*s,-.273,.018],[.074*s,-.399,.015]]);
       cut(knee,selvedge,[[-.371,.069,.084],[-.381,.081,.087],[-.414,.082,.088],[-.422,.077,.081]],.009)
     }
     cut(knee,denim,[[.077,.062,.058],[.023,.088,.094],[-.063,.089,.094],[-.131,.086,.093,.007],[-.195,.082,.09,.009],[-.28,.072,.079],[-.33,.077,.082],[-.372,.069,.078],[-.391,.076,.081],[-.41,.082,.083],[-.432,.078,.08]],.032);
   }else{
     const wash=0x45566c,indigo=0x263448,edge=0x5c6980,thread=0x846c53;
     drape(hip,s,denim,[
       [.042,.036,.05],[.007,.079,.098,0,-.012],[-.03,.09,.108,.003,-.009],[-.068,.109,.127,.003,-.007],
       [-.108,.111,.128,.001,-.003],[-.167,.108,.119,-.005,0,-.012],
       [-.206,.099,.111,-.007,0,-.016,wash],[-.286,.091,.096,-.01,0,-.008,wash],
       [-.324,.093,.096,-.011,0,.013],[-.345,.085,.089,-.01,0,.018],
       [-.367,.09,.093,-.008,0,.012],[-.391,.082,.084,-.006,0,-.006],
       [-.419,.089,.093,-.005,0,-.02,wash],[-.448,.081,.084,-.005,0,-.011,wash],
       [-.472,.075,.076,-.003],[-.495,.054,.057],[-.506,.006,.008]
     ]);
     drape(knee,s,denim,[
       [.062,.053,.06],[.032,.076,.08,-.004],[.004,.079,.085,-.005,0,.009,wash],
       [-.018,.084,.087,-.002,0,.011,wash],[-.036,.076,.082,.002,0,.008],
       [-.067,.081,.09,.007,0,-.013],[-.11,.082,.091,.012,0,-.01],
       [-.172,.077,.086,.011],[-.267,.066,.074,.006,0,.012,indigo],
       [-.308,.074,.081,.004,0,.019],[-.325,.065,.072,.003,0,.017],
       [-.354,.077,.083,.003,0,-.006,wash],[-.37,.071,.077,.002,0,-.013],
       [-.393,.076,.08,0,0,-.006],[-.414,.067,.073]
     ],.024);
     // Patch pockets follow the seated thigh. Stitching and the side seam
     // are in the same draw as the trousers, even with both legs bent.
     const pocket=[[-.061,-.071,.129],[0,-.066,.136],[.06,-.061,.115],[.052,-.146,.105],[.003,-.177,.115],[-.054,-.159,.107]];
     const patch=batches.get(hip),start=patch.p.length/3;
     patch.p.push(0,-.115,.136);
     const dye=new T.Color(indigo);
     patch.c.push(dye.r,dye.g,dye.b);
     for(let i=0;i<pocket.length;i++){
       const [x,y,z]=pocket[i],j=start+1+i,k=start+1+(i+1)%pocket.length;
       patch.p.push(s*x,y,z);patch.c.push(dye.r,dye.g,dye.b);
       patch.index.push(start,s<0?j:k,s<0?k:j)
     }
     cord(hip,thread,.0016,pocket.slice(0,3).map(([x,y,z])=>[s*x,y,z+.001]));
     cord(hip,edge,.0013,pocket.slice(2).concat([pocket[0]]).map(([x,y,z])=>[s*x,y,z+.001]));
     cord(hip,edge,.0021,[[.106*s,-.11,.023],[.106*s,-.153,.021],[.097*s,-.204,.019],[.089*s,-.289,.017],[.089*s,-.325,.014],[.084*s,-.383,.018],[.083*s,-.429,.011]]);
     cord(knee,edge,.002,[[.077*s,-.024,.016],[.082*s,-.097,.024],[.077*s,-.18,.021],[.067*s,-.266,.018],[.071*s,-.313,.018],[.076*s,-.36,.015]]);
     drape(knee,s,edge,[[-.382,.073,.079,0,0,-.006],[-.386,.081,.085,0,0,-.006],[-.419,.08,.084,0,0,-.006],[-.424,.075,.08,0,0,-.006,indigo],[-.426,.059,.065,0,0,-.006,indigo]],.009)
   }
   if(guest?.shoes)guest.shoes(shoe,{cut,cord});
   else if(guest){
     cut(shoe,suit||guest.local==='dancer'?ink:cream,[[.096,.069,.077],[.036,.079,.097],[-.004,.081,.128,-.034],[-.031,.085,.169,-.073],[-.072,.083,.167,-.073],[-.076,.083,.167,-.073,0,0x303142],[-.092,.083,.167,-.073,0,0x303142],[-.093,.001,.002,-.073,0,0x232234]],0);
     box(shoe,guest.top??leather,s*.074,-.017,-.057,.017,.048,.138,0,-.22);
     box(shoe,guest.trim??orange,0,.005,.09,.081,.03,.015);
   }else{
     // Low top with a raised heel counter, suede toe cap and gum outsole.
     const rubber=0xcec4ac,gum=0x574437,bone=0xeee4cd,suede=0xc2b69f;
     cut(shoe,bone,[
       [.056,.056,.062,.005],[.041,.065,.079,.004],[.021,.069,.108,-.021],
       [.004,.072,.13,-.042],[-.009,.073,.148,-.062],[-.018,.075,.157,-.07,0,suede],
       [-.033,.077,.163,-.073,0,suede],[-.045,.078,.164,-.073,0,suede],
       [-.047,.08,.166,-.073,0,rubber],[-.052,.081,.166,-.073,0,bone],
       [-.074,.081,.166,-.073,0,bone],[-.078,.081,.166,-.073,0,gum],
       [-.089,.08,.165,-.073,0,gum],[-.092,.001,.003,-.073,0,gum]
     ],0,28);
     cut(shoe,0x703124,[[.037,.04,.018,.069],[.021,.044,.017,.074],[-.009,.039,.015,.077],[-.014,.026,.015,.077]]);
     box(shoe,orange,0,.009,.092,.028,.005,.003);
     for(let i=0;i<4;i++){
       const y=.034-i*.013,z=-.091-i*.029;
       cord(shoe,cream,.004,[[-.035,y-.003,z],[0,y+.004,z-.006],[.035,y-.007,z-.013]])
     }
     for(let i=0;i<8;i++)box(shoe,i===2?0x783b29:0x3b3433,0,-.092,.046-i*.034,i===0||i===7?.073:.114,.005,.017)
   }
   return {s,arm,elbow,hip,knee,shoe,wrist,fingers,thumb}
 });
 if(zia){
   // Worn leather shoulder bag. The strap follows the front of the shirt.
   const hide=0x4e2b20,trim=0xb17b45;
   const strap=[[-.143,.565,.047],[-.144,.577,-.038],[-.127,.53,-.101],[-.064,.406,-.169],[.031,.262,-.135],[.145,.123,-.082],[.217,.068,.009]];
   for(let k=-1;k<=1;k++)cord(body,k?hide:0x74402d,.007,strap.map(([x,y,z])=>[x+k*.011,y,z]));
   cord(body,hide,.015,[strap[0],[-.084,.468,.141],[.041,.319,.147],[.155,.149,.112],[.218,.059,.067]]);
   cut(body,hide,[[.113,.016,.046,.033,.218],[.083,.064,.114,.033,.227],[.009,.076,.128,.033,.22],[-.088,.068,.131,.033,.217],[-.109,.057,.111,.033,.217],[-.113,.003,.01,.034,.216]]);
   cut(body,0x78442d,[[.102,.047,.097,.031,.234],[.071,.063,.121,.031,.239],[.012,.074,.137,.031,.229],[.006,.069,.131,.031,.227]]);
   oval(body,trim,.301,.017,.027,.009,.017,.017)
 }
 const coatMaterial=!guest&&new T.MeshStandardMaterial({vertexColors:true,roughness:.59,metalness:.025});
 if(coatMaterial){
   // Leather grain follows the sleeve in its local frame. Filter the pores at
   // distance so highlights stay stable while Keith moves past the shop lights.
   const grain=new Uint8Array(128*128*4);
   let state=3561;
   for(let i=0;i<grain.length;i+=4){
     state=(Math.imul(state,1664525)+1013904223)>>>0;
     const fold=sin((i%512)*.073631+.48*sin((i>>9)*.245436));
     grain[i]=80+(state>>>25)+19*fold;
     grain[i+1]=188+(state>>>26)+10*fold;
     grain[i+2]=grain[i+3]=255
   }
   const hide=new T.DataTexture(grain,128,128);
   hide.wrapS=hide.wrapT=T.RepeatWrapping;hide.generateMipmaps=true;
   hide.minFilter=T.LinearMipmapLinearFilter;hide.magFilter=T.LinearFilter;hide.needsUpdate=true;
   coatMaterial.bumpMap=coatMaterial.roughnessMap=hide;coatMaterial.bumpScale=.00042
 }
 guest?.tailor?.({head,body,limbs,batches,oval,box,cut,cord,drape});
 finish(parent=>coatMaterial&&(parent===body||limbs.some(l=>parent===l.arm||parent===l.elbow))&&coatMaterial);
 if(guest?.cast)sew(T,body,head,limbs);
 if(!guest){
   // A curved chenille badge, hand-drawn on canvas once. A sunset over
   // the Nami breakwater doubles as the tyre of the club's winged wheel.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=384;
   const ctx=canvas.getContext('2d'),white='#fff2c9',shadow='#112638';
   ctx.translate(192,192);ctx.fillStyle=white;ctx.textAlign='center';ctx.lineJoin='round';
   function arcText(str,r,start,span){
     ctx.font='900 57px Georgia, serif';ctx.strokeStyle=shadow;ctx.lineWidth=9;
     for(let i=0;i<str.length;i++){
       ctx.save();ctx.rotate(start+i*span/(str.length-1));
       ctx.strokeText(str[i],0,-r);ctx.fillText(str[i],0,-r);ctx.restore()
     }
   }
   function disc(r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(0,0,r,0,turn);ctx.fill()}
   arcText('GTA 5.5',125,-.94,1.88);
   ctx.translate(0,-3);disc(105,shadow);disc(99,white);disc(92,'#fd6125');
   ctx.save();ctx.clip();ctx.fillStyle='#ffb534';
   for(let i=0;i<5;i++)ctx.fillRect(-95,-57+14*i,190,4+i);
   ctx.fillStyle=shadow;
   for(let i=0;i<4;i++)ctx.fillRect(-94,13+i*22,188,13+i*2);
   ctx.restore();
   for(const s of [-1,1]){
     ctx.save();ctx.scale(s,1);
     for(let i=0;i<3;i++){
       const path=new Path2D('M20 -11 L182 -52 L158 -21 L20 8Z');
       ctx.fillStyle=white;ctx.lineWidth=10;ctx.strokeStyle=shadow;
       ctx.stroke(path);ctx.fill(path);ctx.translate(0,27);ctx.scale(.89,1)
     }
     ctx.restore()
   }
   disc(51,shadow);disc(36,white);disc(22,shadow);disc(9,white);
   ctx.font='italic 900 48px Georgia, serif';ctx.lineWidth=8;ctx.strokeStyle=shadow;
   ctx.strokeText('Motor Club',0,148);ctx.fillText('Motor Club',0,148);
   const tex=print(T,"jacket",1)||new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
   const g=new T.PlaneGeometry(1,1,20,14);
   const a=g.attributes.position;
   for(let i=0;i<a.count;i++){
     const u=a.getX(i),y=a.getY(i);
     a.setXYZ(i,u*.368,.339+y*.336,.018+(.148+.015*y)*Math.sqrt(1-(1.66*u)**2))
   }
   g.computeVertexNormals();
   body.add(new T.Mesh(g,new T.MeshStandardMaterial({map:tex,alphaTest:.35,roughness:.86,emissive:0xffb95f,emissiveMap:tex,emissiveIntensity:.147})));
 }
 // Distance drives the stride. The supporting shoe rolls from heel to toe
 // while the other knee swings past it. Two-link IK keeps the sole planted.
 let phase=0,pace=0,air=0,airTime=0,previousLift=0,lean=0,previousYaw=0;
 let previousPace=0,drive=0,lead=1,compression=0,settle=1;
 const blend=(a,b,m)=>a+(b-a)*m;
 function update(dt,t,speed,altitude=0,lift=0,look=0,gesture=0,load=0,street=null){
   const airborne=altitude>.001;
   root.userData.seated=false;
   if(airborne&&!airTime)lead=sin(turn*(phase+.08))>0?-1:1;
   const touching=airTime>0&&!airborne;
   if(touching){compression=clamp(-previousLift/4.7);settle=0}
   // The shoe contacts the pavement before the hips absorb the landing.
   const land=compression*(settle<.27?sin(PI*.5*settle/.27):.5+.5*cos(PI*(settle-.27)/.73));
   settle=min(1,settle+dt/.31);
   previousLift=lift;airTime=airborne?airTime+dt:0;
   const thrust=guest||airborne||!dt?0:max(-1,min(1,(speed-previousPace)/(dt*28)));
   drive=blend(drive,thrust,1-exp(-dt*13));previousPace=speed;
   pace=blend(pace,speed,1-exp(-dt*19));
   air=blend(air,airborne?1:0,1-exp(-dt*(airborne?18:24)));
   const flight=air*clamp(altitude/.32);
   const walk=clamp(pace/1.28),run=clamp((pace-1.9)/4.2),sprint=clamp((pace-5)/4);
   const stride=1.05+.299*pace+.28*run+(street?.59*sprint:0),old=phase;
   phase=(phase+dt*speed/stride*(1-flight*.96))%1;
   root.userData.footfall=touching||(!airborne&&speed>.4&&(old<.5)!==(phase<.5));
   const wave=cos(turn*phase),sway=wave*walk;
   const breath=reduced?0:sin(t*2.16),idle=reduced?0:sin(t*.86+.92)*(1-walk);
   // One leg takes the weight while the other rests half a step ahead.
   // On the move the support switches at heel strike. Keep both soles flat.
   const rest=port?(1-walk)*(1-air):0;
   const weight=rest*((guest?.local%2?-.71:.73)+idle*.18);
   const yaw=root.rotation.y-previousYaw;
   previousYaw=root.rotation.y;
   lean=blend(lean,walk*max(-1,min(1,atan2(sin(yaw),cos(yaw))/max(.09,dt*5))),1-exp(-dt*8));
   const stance=min(.602,.797/stride),reach=.5*stride*stance*walk;
   const contact=clamp(phase%.5/stance),plant=reach*(2*contact-1);
   const pump=cos(turn*(phase+.25-stance*.5))*walk;
   const braking=street?.plant||0,turnIn=street?.turn||0;
   const crouch=land*.169+load*.167+abs(drive)*.058+.097*braking;
   const bob=cos(2*turn*(phase-stance*.5))*walk;
   const rise=min(.092+Math.sqrt(.913**2-plant*plant),
      .983-.071*run+.004*breath*(1-walk)-(.018+.024*run)*bob)-crouch;
   const lateral=.031*walk*sin(turn*phase)+.012*idle+.044*weight;
   if(street){
     street.sway=(1-air)*.034*walk*sin(turn*phase);
     street.dip=-(1-air)*(.012+.012*run)*bob-.048*land-.024*braking
   }
   pelvis.position.set(lateral,rise,0);
   pelvis.rotation.set(0,.117*sway+.131*flight*lead+.088*weight,-.031*sway+.017*idle+.051*lean+.062*weight);
   body.position.copy(pelvis.position);
   body.rotation.set(-.028-.158*run-.092*sprint-.13*air-.312*land-.26*load-.205*drive,
     -.181*sway+.067*idle-.176*flight*lead,-.033*sway-.03*idle+.195*lean);
   head.rotation.set(.016+.124*run+.06*sprint-.076*air+.169*land+.142*load+.135*drive,.129*sway+.34*idle+look+.143*lean+.11*flight*lead,.025*breath-.063*lean);
   if(port){
     const transfer=walk*(1-air)*sin(turn*(phase+.09));
     body.rotation.x-=.028*rest+.014*transfer;
     body.rotation.y-=.109*weight+.028*transfer;
     body.rotation.z+=.034*weight+.023*transfer;
     head.rotation.x-=.042*rest;
     head.rotation.y+=.22*weight+.048*transfer;
     head.rotation.z-=.057*weight
   }
   if(street){
     body.rotation.y+=turnIn*.27;
     head.rotation.y+=turnIn*.44;
     body.rotation.x+=.19*braking;
     head.rotation.x-=.118*braking;
     pelvis.rotation.y+=.11*turnIn
   }
   if(eyes&&!reduced){
     // Brief closure, slower reopening. People walking together have
     // different intervals and don't all blink with the breathing cycle.
     const beat=Number(guest?.face)||0;
     const cycle=t*(1+.081*sin(beat*2.8))+beat*1.473+.247*sin(.735*t+beat);
     const blink=cycle%3.92;
     eyes.scale.y=1-.98*clamp((blink-2.14)*17)*clamp((2.34-blink)*8.5);
     if(guest?.cast)head.talk(0,0,.064*Math.tanh(8*sin(2.26*cycle)))
   }
   for(const {s,arm,elbow,hip,knee,shoe} of limbs){
     const q=(phase+(s===1?0:.5))%1;
     const travel=clamp((q-stance)/(1-stance)),swing=sin(PI*travel);
     const heel=max(0,1-q/stance*4),toe=max(0,1-(stance-q)/stance*5);
     const tuck=clamp((lift+5.2)/6.4);
     // Blend ankle targets before solving. Interpolating the joint angles
     // themselves lets the extended leg sink through the road on landing.
     const leading=s===lead;
     const roll=blend(walk*(q<stance?.16*heel-.39*toe:blend(-.39,.16,travel)-swing*(.25+.88*run)),leading?-.085-.256*tuck:-.33-.49*tuck,flight);
     const groundZ=reach*(q<stance?2*q/stance-1:cos(PI*travel))+(1-walk)*s*.067;
     const z=blend(groundZ+.064*s*weight,leading?-.084-.346*tuck:.255+.121*tuck,flight);
     const ankle=.093*cos(roll)+sin(roll)*(roll>0?.095:-.24);
     const hipY=rise+weight*s*.012;
     const groundY=hipY-ankle-walk*swing*(.067+.188*run+(street?.144:.074)*sprint)*(1+.44*cos(PI*travel));
     const dy=blend(groundY,leading?.859-(street?.56:.423)*tuck:.831-.249*tuck,flight);
     const bend=acos(clamp(hypot(z,dy)/.914));
     hip.position.set(s*(port?.094:.102)+lateral,hipY,0);
     hip.rotation.x=atan2(-z,dy)+bend;
     hip.rotation.y=0;
     hip.rotation.z=port?s*(.051*rest-.019*walk)-rest*(lateral+.019*weight):s*(.011+.05*(1-walk))+.024*idle;
     if(port)shoe.rotation.z=-hip.rotation.z*(1-swing*walk);
     knee.rotation.x=-2*bend;
     shoe.rotation.x=-hip.rotation.x-knee.rotation.x+roll;
     shoe.rotation.y=-s*(.122+.083*rest)*(1-run)+.046*weight;
     const liftArm=gesture<0?-gesture:s===-1?gesture:0;
     const reachArm=blend(-.186-.348*run-s*(.311+.586*run+.114*sprint)*pump-.52*load+.19*land,
       .21-s*lead*.98+.49*tuck,air);
     arm.rotation.x=blend(reachArm,.91,liftArm);
     if(street)arm.rotation.x+=.26*air-.48*load+s*.34*turnIn-.19*braking;
     arm.rotation.z=s*blend(.095+.026*breath+.067*run+.38*air+.19*land+.11*load,.95+.12*sin(8*t),liftArm);
     arm.rotation.y=-s*(.15*run+.137*air);
     elbow.rotation.x=blend(.328+run*1.022+.023*breath+.16*air+.192*land,1.84+.18*sin(t*7.6),liftArm);
     elbow.rotation.z=-s*(.047+run*.24);
     if(port){
       // Elbows lag the shoulders by part of the gait, then relax on the
       // back swing. This keeps the wrists close to the ribs at a sprint.
       const release=1-liftArm,lag=sin(turn*(phase+.25-stance*.5))*walk*(1-air);
       const armRest=rest*(.071*s+.036*breath);
       arm.rotation.x+=release*(-.063*rest+armRest-.117*s*lag+.033*run);
       arm.rotation.z+=s*release*(rest*(.095+.029*s+.019*breath)+.04*walk+.051*run);
       arm.rotation.y-=s*release*(.151*rest+.063*walk);
       elbow.rotation.x+=release*(.107*rest-.073*s*weight+.13*s*lag-.182*run+.133*run*s*pump);
       elbow.rotation.z-=s*release*(.086*rest+.044*walk)
     }
     if(zia){
       if(s===-1){
         arm.rotation.x=blend(arm.rotation.x,.64,max(0,gesture));
         elbow.rotation.x=blend(elbow.rotation.x,2.19+.11*sin(t*7.6),max(0,gesture))
       }else{
         arm.rotation.z+=.085*rest;
         arm.rotation.x+=.22*rest;
         elbow.rotation.x+=.23*rest
       }
     }
   }
   if(street?.fatal)collapse(street);
   else if(street?.fall)recover(street.fall,street.side)
 }

 // The hips drop first, then shoulders, wrists and heels settle separately.
 // Hold the final articulated pose even after the street moves out of view.
 function collapse({time,side,toward=1,spread=.5}){
   root.userData.footfall=false;
   const ease=(a,b)=>{const x=clamp((time-a)/(b-a));return x*x*(3-2*x)};
   const t=ease(0,.185),land=ease(.07,.408),flat=ease(.17,.55);
   const rebound=sin(PI*clamp((time-.409)/.153));
   const rest=ease(.47,.93),w=side*(.18+.13*spread);
   const y=.964-.793*land+.036*rebound+(toward<0?.025:0)*flat;
   for(const node of [pelvis,body]){
     const top=node===body;
     node.position.set(blend(node.position.x,.033*side*flat,t),blend(node.position.y,y,t),0);
     node.rotation.set(blend(node.rotation.x,toward*(top?.28+1.317*flat-.074*rebound:.41*land),t),
       blend(node.rotation.y,w*(1-.94*flat),t),blend(node.rotation.z,-w*(top?.95:.37)*land,t))
   }
   head.rotation.set(toward*(-.33*land+.398*ease(.34,.65)),toward<0?side*(1.38*ease(.26,.52)+.13*rest):w*(.34+1.7*rest),-w*.52*land);
   for(const {s,hip,knee,shoe,arm,elbow} of limbs){
     const first=s===side;
     const swing=ease(first?.07:.16,first?.43:.53),loose=ease(first?.36:.45,first?.81:.93);
     // Solve each link to ground height. Turn the toe out when face down.
     const toe=toward<0;
     const heel=.113+(toe?.286:.162)*(swing-loose)+(toe?.006:-.011)*loose;
     const flex=(first?.163+.12*spread:.04)*(toe?0:1);
     const joint=.11+(y-.169)*.504+flex*swing;
     const thigh=toward*acos(max(-1,min(1,(y-joint)/.457)));
     const calf=toward*acos(max(-1,min(1,(joint-heel)/.457)));
     hip.position.y=pelvis.position.y;hip.position.x=s*.102+pelvis.position.x;
     hip.rotation.set(blend(hip.rotation.x,thigh,t),-s*toward*(first?.38:.15)*swing,0,'YXZ');
     knee.rotation.set(blend(knee.rotation.x,calf-thigh,t),0,0);
     shoe.rotation.set(blend(shoe.rotation.x,(toe?-1.65:1.51)*swing-calf,t),
       -s*(toe?1.29:.34)*swing,0);
     const bend=(first?.36:.16)+.61*spread;
     arm.rotation.set(blend(arm.rotation.x,toward*((toward<0?1.13:.74)*(1-loose)-(first?.2+.14*spread:.192)*loose),t),0,
       s*(.32+(.42+bend)*flat-.32*loose));
     elbow.rotation.set(blend(elbow.rotation.x,1.01*(1-loose)-.064*toward*loose,t),0,s*(.22-(first?.96:.45)*loose))
   }
 }
 // Hands come up, hips hit, one leg overruns the other. The return starts
 // on one elbow, then shifts the weight over the planted foot.
 function recover(time,side){
   root.userData.footfall=false;
   function ease(a,b){const f=clamp((time-a)/(b-a));return f*f*(3-2*f)}
   const mix=ease(0,.21)*(1-ease(1.03,1.36));
   const drop=ease(.08,.335),rock=ease(.28,.46),prop=ease(.51,.87),stand=ease(.82,1.34);
   const y=.87-.658*drop+.037*prop+.67*stand;
   const tilt=.18+.71*drop+.52*rock-1.69*prop-.45*stand;
   const twist=side*(.27*drop+.2*prop)*(1-stand);
   const shift=side*(.064*drop+.059*prop)*(1-stand);
   for(const node of [pelvis,body]){
     node.position.y=blend(node.position.y,y,mix);
     node.position.x=blend(node.position.x,shift,mix);
     node.rotation.x=blend(node.rotation.x,node===body?tilt:.22*drop,mix);
     node.rotation.y=blend(node.rotation.y,node===body?twist:twist*.46,mix);
     node.rotation.z=blend(node.rotation.z,node===body?-twist*.53:0,mix)
   }
   head.rotation.x=blend(head.rotation.x,-.39*drop+.54*prop,mix);
   for(const l of limbs){
     const {s,hip,knee,shoe,arm,elbow}=l,front=s===side;
     const kick=Math.sin(PI*clamp((time-(front?.14:.24))/.48));
     const stretch=ease(.04,.35);
     const reach=(.17+stretch*(front?.59:.415))*(1-prop)+(front?.34:-.24)*prop*(1-stand);
     const dy=y-.106-kick*(front?.26:.14);
     const bend=acos(clamp(hypot(reach,dy)/.914));
     hip.position.y=pelvis.position.y;hip.position.x=s*.102+pelvis.position.x;
     hip.rotation.x=blend(hip.rotation.x,atan2(reach,dy)+bend,mix);
     hip.rotation.z=blend(hip.rotation.z,s*(.09+.175*drop),mix);
     knee.rotation.x=blend(knee.rotation.x,-2*bend,mix);
     shoe.rotation.x=blend(shoe.rotation.x,-hip.rotation.x-knee.rotation.x+.18*kick,mix);
     const brace=front?.48:-.52;
     arm.rotation.x=blend(arm.rotation.x,1.42+brace-drop*(1.14+brace)-tilt*.73+prop*brace,mix);
     arm.rotation.z=blend(arm.rotation.z,s*(.32+.96*rock-.96*prop),mix);
     elbow.rotation.x=blend(elbow.rotation.x,.72+.38*kick-.48*rock+.4*prop,mix)
   }
 }
 function seat(amount,steering=0,door=0,side=-1){
   const m=clamp(amount),reach=clamp(door);
   root.userData.footfall=false;root.userData.seated=m>.72;
   for(const part of [pelvis,body]){
     part.position.y=blend(part.position.y,.47,m);
     part.position.x=blend(part.position.x,side*.068*reach,m);
     part.rotation.y=blend(part.rotation.y,-side*.47*reach,m)
   }
   body.rotation.x=blend(body.rotation.x-.428*reach,.084-.23*reach,m);
   body.rotation.z=blend(body.rotation.z,-.312*side*reach,m);
   head.rotation.set(blend(-.087*reach,-.037,m),-m*(.177*steering+side*.51*reach),0);
   for(const {s,arm,elbow,hip,knee,shoe} of limbs){
     const opening=s===side?reach:0;
     const thigh=hip.rotation.x,shin=thigh+knee.rotation.x;
     // Swing the heels over the sill before lowering the hips onto the seat.
     const over=sin(PI*m);
     const dy=blend(.457*(cos(thigh)+cos(shin)),.016+.013*s,m)-.255*over;
     const z=blend(.457*(sin(thigh)+sin(shin)),.78+.035*s,m+.18*over);
     const roll=blend(shin+shoe.rotation.x,.246,m);
     const bend=acos(clamp(hypot(z,dy)/.914));
     hip.position.y=blend(hip.position.y,.47,m);
     hip.rotation.x=atan2(z,dy)+bend;
     hip.rotation.y=-s*(.078+.37*opening)*m;
     hip.rotation.z=blend(hip.rotation.z,s*.072,m);
     knee.rotation.x=-2*bend;
     shoe.rotation.x=roll-hip.rotation.x-knee.rotation.x;
     arm.rotation.x=blend(blend(arm.rotation.x,.78,opening),.706-.213*s*steering+.44*opening,m);
     arm.rotation.z=blend(blend(arm.rotation.z,s*.398*opening,opening),s*(.128+opening*.511),m);
     elbow.rotation.z=blend(elbow.rotation.z,-s*.229,m);
     elbow.rotation.x=blend(blend(elbow.rotation.x,.381,opening),.94-.37*opening,m)
   }
 }
 update(0,0,0);
 return {root,head,body,pelvis,limbs,update,seat,ticket,feet:limbs.map(l=>l.shoe)}
}
