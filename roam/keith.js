// The same head fits both the skiff saddle and the desert walking rig.
// Widths and offsets are in metres. Local forward is -Z.
export function keithHead(T){
 const {PI,cos,sin}=Math;
 const skin=0xb87044,ear=0x995135,hair=0x211718,wool=0x14131a,frame=0x2e2020,gold=0xecad51;
 const face=new T.Group(),p=[],tints=[],index=[],colour=new T.Color();
 const ball=new T.SphereGeometry(1,16,10),d=new T.Object3D(),v=new T.Vector3();
 function add(g,c,x=0,y=0,z=0,w=1,h=1,l=1,tilt=0,yaw=0,roll=0){
   const base=p.length/3;
   d.position.set(x,y,z);d.scale.set(w,h,l);d.rotation.set(tilt,yaw,roll,'YXZ');d.updateMatrix();
   colour.set(c);
   for(let j=0;j<g.attributes.position.count;j++){
     v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(d.matrix);
     p.push(v.x,v.y,v.z);tints.push(colour.r,colour.g,colour.b)
   }
   for(const i of g.index.array)index.push(i+base)
 }
 function oval(c,...a){add(ball,c,...a)}
 function line(c,r,...path){
   const spline=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)));
   add(new T.TubeGeometry(spline,Math.max(5,path.length*3),r,6,false),c)
 }
 function profile(c,rows,rib=0){
   const n=rib?96:36;
   for(let j=0;j<rows.length;j++){
     const [y,w,r,z]=rows[j],base=p.length/3;
     for(let i=0;i<n;i++){
       const a=i*2*PI/n,m=rib&&i%2?1-rib:1;
       p.push(w*sin(a)*m,y,r*cos(a)*m+z);
       colour.set(c).multiplyScalar(m===1?1:.72);tints.push(colour.r,colour.g,colour.b);
       if(j){
         const a=base+i,b=base+(i+1)%n;
         index.push(a-n,a,b-n,b-n,a,b)
       }
     }
   }
 }
 profile(skin,[[.128,.012,.025,.012],[.093,.096,.127,.008],[.061,.111,.14,.006],[.025,.111,.143,.003],[.002,.109,.14,0],[-.027,.103,.133,-.004],[-.072,.089,.119,-.012],[-.092,.078,.104,-.025],[-.115,.048,.077,-.043],[-.12,.024,.052,-.059],[-.12,.001,.003,-.06]]);
 // A rolled cap with a finely ribbed cuff, slightly higher across the brow.
 profile(wool,[[.19,.001,.001,.034],[.184,.05,.063,.032],[.163,.089,.113,.028],[.13,.116,.147,.018],[.087,.121,.155,.013],[.072,.112,.146,.01]]);
 profile(0x222027,[[.124,.117,.148,.02],[.119,.126,.156,.015],[.076,.127,.161,.014],[.07,.119,.156,.013]],.017);
 add(new T.BoxGeometry(.019,.029,.011),0xb22617,-.119,.089,-.039,1,1,1,0,1.24,-.05);
 for(const s of [-1,1]){
   oval(skin,.11*s,-.001,.003,.021,.037,.02);
   oval(ear,.12*s,-.002,-.01,.009,.022,.008);
   oval(hair,s*.106,.039,-.032,.009,.04,.018,0,0,-s*.041);
   // Eyebrows follow the upper rim. A gauged bridge holds both lenses.
   line(hair,.0063,[s*.016,.045,-.137],[s*.041,.054,-.131],[s*.064,.05,-.113],[s*.086,.038,-.088]);
   oval(0xf3d5af,s*.047,.015,-.127,.024,.008,.005,0,-s*.43);
   oval(hair,s*.046,.015,-.133,.009,.009,.005);
   oval(0xfffbea,s*.046-.002,.018,-.138,.002,.002,.0015);
   line(hair,.0024,[s*.025,.018,-.138],[s*.046,.024,-.134],[s*.071,.017,-.12]);
   add(new T.TorusGeometry(.044,.0033,8,44),frame,.052*s,.012,-.151,1,.96,1,0,-s*.21);
   line(frame,.0029,[s*.094,.022,-.142],[s*.108,.024,-.104],[s*.116,.024,.005],[s*.118,.014,.016]);
   oval(gold,s*.098,.024,-.137,.005,.004,.004);
   // A fine moustache, with the two characteristic long corners.
   line(hair,.0067,[s*.003,-.035,-.141],[s*.023,-.036,-.14],[s*.049,-.039,-.124],[s*.059,-.052,-.114]);
   line(0x6c3026,.0043,[0,-.063,-.138],[s*.023,-.061,-.136],[s*.047,-.052,-.124])
 }
 oval(skin,0,-.002,-.135,.014,.034,.019,.18);
 oval(0xc57b4b,0,-.018,-.15,.022,.012,.018);
 line(frame,.0036,[-.009,.023,-.156],[0,.026,-.16],[.009,.023,-.156]);
 oval(0x291b19,0,-.081,-.134,.013,.006,.004);
 line(hair,.009,[-.075,-.091,-.068],[-.051,-.111,-.101],[0,-.119,-.12],[.051,-.111,-.101],[.075,-.091,-.068]);
 oval(hair,0,-.114,-.112,.041,.015,.015);
 add(new T.TorusGeometry(.011,.0027,7,18),gold,.121,-.034,-.005,1,1,1,0,1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(index);
 g.setAttribute('color',new T.Float32BufferAttribute(tints,3));g.computeVertexNormals();
 const model=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.63}));
 model.castShadow=model.receiveShadow=true;face.add(model);
 // A transparent lens keeps his eyes visible even with the sun behind him.
 const glass=new T.MeshPhongMaterial({color:0x85cada,specular:0xffffff,shininess:89,transparent:true,opacity:.105,depthWrite:false});
 for(const s of [-1,1]){
   const pane=new T.Mesh(ball,glass);pane.scale.set(.043,.041,.005);
   pane.position.set(.052*s,.012,-.151);pane.rotation.y=-s*.21;face.add(pane)
 }
 return face
}

